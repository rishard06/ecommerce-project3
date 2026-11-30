import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestPrismaClient } from "@/lib/prisma-test-client";

/**
 * Loads the disposable test database URL. Tests must never fall back to the
 * application database: if `DATABASE_URL_TEST` is missing or points at the
 * same server/database as `DATABASE_URL`, the suite fails before any query.
 */
function loadTestDatabaseUrl(): string {
  try {
    process.loadEnvFile?.(".env");
  } catch {
    // `.env` is optional; the test URL may be provided by the shell.
  }

  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl) {
    throw new Error(
      "DATABASE_URL_TEST must be set to the disposable test database URL.",
    );
  }
  if (testUrl === process.env.DATABASE_URL) {
    throw new Error(
      "Refusing to run database tests: DATABASE_URL_TEST matches DATABASE_URL.",
    );
  }
  return testUrl;
}

const testDatabaseUrl = loadTestDatabaseUrl();
// Point the application singleton at the same disposable database. This is set
// before the service module (and therefore `lib/prisma`) is imported below.
process.env.DATABASE_URL = testDatabaseUrl;

// Test files share one disposable database, so serialize them with a
// PostgreSQL advisory lock. A single pooled connection guarantees the session
// holding the lock stays alive until `afterAll`.
const testPrisma = createTestPrismaClient(
  `${testDatabaseUrl}${testDatabaseUrl.includes("?") ? "&" : "?"}connection_limit=1`,
);

const TEST_DATABASE_LOCK_KEY = 728674001;

const { createPendingOrder, InsufficientStockError } = await import(
  "./create-pending-order"
);

const SHIPPING = {
  fullName: "Jane Doe",
  line1: "123 Main Street",
  city: "Springfield",
  region: "IL",
  postalCode: "62701",
  country: "US",
};

let sequence = 0;
function nextToken(prefix: string): string {
  sequence += 1;
  return `${prefix}-${sequence}`;
}

async function createUser() {
  const id = nextToken("user");
  return testPrisma.user.create({
    data: {
      id,
      name: "Test User",
      email: `${id}@example.com`,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  });
}

interface VariantOptions {
  priceCents?: number;
  onHand?: number;
  reserved?: number;
}

async function createVariant(options: VariantOptions = {}) {
  const token = nextToken("fixture");
  const category = await testPrisma.category.create({
    data: { slug: `category-${token}`, name: "Test Category" },
  });
  const product = await testPrisma.product.create({
    data: {
      slug: `product-${token}`,
      title: `Product ${token}`,
      description: "Test product",
      status: "ACTIVE",
      categoryId: category.id,
    },
  });
  const variant = await testPrisma.productVariant.create({
    data: {
      productId: product.id,
      sku: `sku-${token}`,
      name: "Default",
      priceCents: options.priceCents ?? 1999,
      onHand: options.onHand ?? 10,
      reserved: options.reserved ?? 0,
    },
  });

  return { category, product, variant };
}

async function createCoupon(overrides: Record<string, unknown> = {}) {
  const token = nextToken("coupon");
  const { ...rest } = overrides;
  return testPrisma.coupon.create({
    data: {
      code: token.toUpperCase(),
      percentOff: 10,
      amountOffCents: null,
      minSubtotalCents: 0,
      expiresAt: null,
      maxUses: null,
      usedCount: 0,
      ...rest,
    } as never,
  });
}

async function expectNoOrderRows() {
  expect(await testPrisma.order.count()).toBe(0);
  expect(await testPrisma.orderItem.count()).toBe(0);
  expect(await testPrisma.payment.count()).toBe(0);
  expect(await testPrisma.reservation.count()).toBe(0);
}

beforeEach(async () => {
  // Foreign-key order matters: children before parents.
  await testPrisma.orderAuditLog.deleteMany();
  await testPrisma.reservation.deleteMany();
  await testPrisma.payment.deleteMany();
  await testPrisma.orderItem.deleteMany();
  await testPrisma.order.deleteMany();
  await testPrisma.webhookEvent.deleteMany();
  await testPrisma.productImage.deleteMany();
  await testPrisma.productVariant.deleteMany();
  await testPrisma.product.deleteMany();
  await testPrisma.category.deleteMany();
  await testPrisma.user.deleteMany();
  await testPrisma.coupon.deleteMany();
});

beforeAll(async () => {
  await testPrisma.$queryRawUnsafe(
    `WITH lock AS (SELECT pg_advisory_lock(${TEST_DATABASE_LOCK_KEY})) SELECT 1 AS locked FROM lock`,
  );
});

afterAll(async () => {
  await testPrisma.$queryRawUnsafe(
    `SELECT pg_advisory_unlock(${TEST_DATABASE_LOCK_KEY}) AS unlocked`,
  );
  await testPrisma.$disconnect();
});

describe("createPendingOrder validation", () => {
  it("rejects an empty cart without creating any rows", async () => {
    const user = await createUser();

    await expect(
      createPendingOrder({
        userId: user.id,
        items: [],
        shipping: SHIPPING,
        idempotencyKey: "key-empty-cart",
      }),
    ).rejects.toThrow();

    await expectNoOrderRows();
  });

  it("rejects a missing user id without creating any rows", async () => {
    const { variant } = await createVariant();

    await expect(
      createPendingOrder({
        userId: "",
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-missing-user",
      }),
    ).rejects.toThrow(/user id/i);

    await expectNoOrderRows();
    expect(
      (await testPrisma.productVariant.findUniqueOrThrow({
        where: { id: variant.id },
      })).reserved,
    ).toBe(0);
  });

  it("rejects an empty idempotency key without creating any rows", async () => {
    const user = await createUser();
    const { variant } = await createVariant();

    await expect(
      createPendingOrder({
        userId: user.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "",
      }),
    ).rejects.toThrow(/idempotency key/i);

    await expectNoOrderRows();
  });

  it("rejects invalid shipping before touching stock", async () => {
    const user = await createUser();
    const { variant } = await createVariant();

    await expect(
      createPendingOrder({
        userId: user.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: { ...SHIPPING, city: "" },
        idempotencyKey: "key-invalid-shipping",
      }),
    ).rejects.toThrow(/city/i);

    await expectNoOrderRows();
    expect(
      (await testPrisma.productVariant.findUniqueOrThrow({
        where: { id: variant.id },
      })).reserved,
    ).toBe(0);
  });
});

describe("createPendingOrder atomic reservations", () => {
  it("rolls back every reserved line when one line has insufficient stock", async () => {
    const user = await createUser();
    const available = await createVariant({ onHand: 5 });
    const scarce = await createVariant({ onHand: 1 });

    const error = await createPendingOrder({
      userId: user.id,
      items: [
        { variantId: available.variant.id, quantity: 2 },
        { variantId: scarce.variant.id, quantity: 2 },
      ],
      shipping: SHIPPING,
      idempotencyKey: "key-rollback",
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(InsufficientStockError);
    expect((error as Error).message).toContain(scarce.variant.id);

    await expectNoOrderRows();
    expect(
      (await testPrisma.productVariant.findUniqueOrThrow({
        where: { id: available.variant.id },
      })).reserved,
    ).toBe(0);
    expect(
      (await testPrisma.productVariant.findUniqueOrThrow({
        where: { id: scarce.variant.id },
      })).reserved,
    ).toBe(0);
  });

  it("allows exactly one of two concurrent requests to take the last unit", async () => {
    const firstUser = await createUser();
    const secondUser = await createUser();
    const { variant } = await createVariant({ onHand: 1 });

    const results = await Promise.allSettled([
      createPendingOrder({
        userId: firstUser.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-race-a",
      }),
      createPendingOrder({
        userId: secondUser.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-race-b",
      }),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
      InsufficientStockError,
    );

    expect(await testPrisma.order.count()).toBe(1);
    expect(await testPrisma.reservation.count()).toBe(1);
    expect(
      (await testPrisma.productVariant.findUniqueOrThrow({
        where: { id: variant.id },
      })).reserved,
    ).toBe(1);
  });

  it("returns the original order for a repeated user-scoped idempotency key, even with no stock left", async () => {
    const user = await createUser();
    const { variant } = await createVariant({ onHand: 2, priceCents: 1999 });

    const input = {
      userId: user.id,
      items: [{ variantId: variant.id, quantity: 2 }],
      shipping: SHIPPING,
      idempotencyKey: "key-idempotent",
    };

    const first = await createPendingOrder(input);

    // Stock is now exhausted; an idempotent retry must still return the order.
    await testPrisma.productVariant.update({
      where: { id: variant.id },
      data: { onHand: 0 },
    });

    const second = await createPendingOrder(input);
    const third = await createPendingOrder(input);

    expect(second.orderId).toBe(first.orderId);
    expect(third.orderId).toBe(first.orderId);
    expect(await testPrisma.order.count()).toBe(1);
    expect(await testPrisma.reservation.count()).toBe(1);
    expect(
      (await testPrisma.productVariant.findUniqueOrThrow({
        where: { id: variant.id },
      })).reserved,
    ).toBe(2);
  });
});

describe("createPendingOrder snapshots", () => {
  it("snapshots authoritative totals, line items, payment, and reservations", async () => {
    const user = await createUser();
    const first = await createVariant({ onHand: 5, priceCents: 1999 });
    const second = await createVariant({ onHand: 5, priceCents: 500 });

    const result = await createPendingOrder({
      userId: user.id,
      items: [
        // Browser-supplied prices must always be ignored.
        {
          variantId: first.variant.id,
          quantity: 2,
          priceCents: 1,
          unitPriceCents: 1,
        },
        { variantId: second.variant.id, quantity: 1 },
      ] as never,
      shipping: { ...SHIPPING, line2: "Apt 4" },
      idempotencyKey: "key-snapshot",
    });

    const order = await testPrisma.order.findUniqueOrThrow({
      where: { id: result.orderId },
      include: { items: true, payment: true, reservations: true },
    });

    expect(order).toMatchObject({
      userId: user.id,
      status: "PENDING",
      fulfillmentStatus: "UNFULFILLED",
      currency: "USD",
      subtotalCents: 4498,
      shippingCents: 0,
      taxCents: 67,
      totalCents: 4565,
      idempotencyKey: "key-snapshot",
      shippingFullName: "Jane Doe",
      shippingLine1: "123 Main Street",
      shippingLine2: "Apt 4",
      shippingCity: "Springfield",
      shippingRegion: "IL",
      shippingPostalCode: "62701",
      shippingCountry: "US",
    });

    expect(order.items).toHaveLength(2);
    expect(
      order.items.find((item) => item.variantId === first.variant.id),
    ).toMatchObject({
      productSlug: first.product.slug,
      sku: first.variant.sku,
      title: first.product.title,
      unitPriceCents: 1999,
      quantity: 2,
      lineTotalCents: 3998,
    });
    expect(
      order.items.find((item) => item.variantId === second.variant.id),
    ).toMatchObject({
      productSlug: second.product.slug,
      sku: second.variant.sku,
      title: second.product.title,
      unitPriceCents: 500,
      quantity: 1,
      lineTotalCents: 500,
    });

    expect(order.payment).toMatchObject({
      status: "PENDING",
      provider: "stripe",
      amountCents: 4565,
      currency: "USD",
    });

    expect(order.reservations).toHaveLength(2);
    const expiresAt = order.reservations[0].expiresAt.getTime();
    expect(expiresAt).toBeGreaterThan(Date.now() + 29 * 60 * 1000);
    expect(expiresAt).toBeLessThan(Date.now() + 31 * 60 * 1000);
    for (const reservation of order.reservations) {
      expect(reservation.status).toBe("ACTIVE");
      expect(reservation.orderId).toBe(order.id);
    }
  });
});

describe("createPendingOrder guest checkout", () => {
  it("creates a PENDING order with reservations for a guest token", async () => {
    const { variant } = await createVariant({ onHand: 5, priceCents: 1999 });
    const guestToken = nextToken("guest");

    const result = await createPendingOrder({
      guestToken,
      items: [{ variantId: variant.id, quantity: 2 }],
      shipping: SHIPPING,
      idempotencyKey: "key-guest",
    });

    const order = await testPrisma.order.findUniqueOrThrow({
      where: { id: result.orderId },
      include: { payment: true, reservations: true },
    });

    expect(order.status).toBe("PENDING");
    expect(order.userId).toBeNull();
    expect(order.guestToken).toBe(guestToken);
    expect(order.idempotencyKey).toBe("key-guest");
    expect(order.totalCents).toBeGreaterThan(0);
    expect(order.payment).toMatchObject({ status: "PENDING" });
    expect(order.reservations).toHaveLength(1);
    expect(order.reservations[0]).toMatchObject({ status: "ACTIVE" });
    expect(
      (
        await testPrisma.productVariant.findUniqueOrThrow({
          where: { id: variant.id },
        })
      ).reserved,
    ).toBe(2);
  });

  it("rejects a request with neither userId nor guestToken", async () => {
    const { variant } = await createVariant();

    await expect(
      createPendingOrder({
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-no-identity",
      }),
    ).rejects.toThrow(/exactly one/i);

    await expectNoOrderRows();
  });

  it("rejects a request with both userId and guestToken", async () => {
    const user = await createUser();
    const { variant } = await createVariant();

    await expect(
      createPendingOrder({
        userId: user.id,
        guestToken: nextToken("guest"),
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-both-identities",
      }),
    ).rejects.toThrow(/exactly one/i);

    await expectNoOrderRows();
  });

  it("returns the original order for a repeated guest-scoped idempotency key", async () => {
    const { variant } = await createVariant({ onHand: 2 });
    const guestToken = nextToken("guest");
    const input = {
      guestToken,
      items: [{ variantId: variant.id, quantity: 2 }],
      shipping: SHIPPING,
      idempotencyKey: "key-guest-idempotent",
    };

    const first = await createPendingOrder(input);
    const second = await createPendingOrder(input);

    expect(second.orderId).toBe(first.orderId);
    expect(await testPrisma.order.count()).toBe(1);
    expect(await testPrisma.reservation.count()).toBe(1);
  });
});

describe("createPendingOrder with couponCode (Task 10)", () => {
  it("snapshots discountCents + couponCode and increments usedCount once", { timeout: 60000 }, async () => {
    const user = await createUser();
    const { variant } = await createVariant({ onHand: 5, priceCents: 2000 });
    const coupon = await createCoupon({ percentOff: 10 });

    const result = await createPendingOrder({
      userId: user.id,
      items: [{ variantId: variant.id, quantity: 1 }],
      shipping: SHIPPING,
      idempotencyKey: "key-coupon-percent",
      couponCode: coupon.code,
    });

    // subtotal 2000; 10% -> 200; tax on 1800 -> 27; total 1827.
    const order = await testPrisma.order.findUniqueOrThrow({
      where: { id: result.orderId },
      include: { payment: true },
    });
    expect(order).toMatchObject({
      subtotalCents: 2000,
      discountCents: 200,
      couponCode: coupon.code,
      taxCents: 27,
      totalCents: 1827,
    });
    expect(order.payment).toMatchObject({
      amountCents: 1827,
      status: "PENDING",
    });
    expect(
      (await testPrisma.coupon.findUniqueOrThrow({ where: { code: coupon.code } }))
        .usedCount,
    ).toBe(1);
  });

  it("rejects a coupon that covers the full order without writing anything", { timeout: 60000 }, async () => {
    const user = await createUser();
    const { variant } = await createVariant({ onHand: 5, priceCents: 1999 });
    const coupon = await createCoupon({
      percentOff: null,
      amountOffCents: 5000,
    });

    await expect(
      createPendingOrder({
        userId: user.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-coupon-fixed-clamp",
        couponCode: coupon.code,
      }),
    ).rejects.toThrow(/covers the full order/i);

    await expectNoOrderRows();
    expect(
      (await testPrisma.coupon.findUniqueOrThrow({ where: { code: coupon.code } }))
        .usedCount,
    ).toBe(0);
    expect(
      (
        await testPrisma.productVariant.findUniqueOrThrow({
          where: { id: variant.id },
        })
      ).reserved,
    ).toBe(0);
  });

  it("rejects a 100% coupon without writing anything", { timeout: 60000 }, async () => {
    const user = await createUser();
    const { variant } = await createVariant({ onHand: 5, priceCents: 2000 });
    const coupon = await createCoupon({ percentOff: 100 });

    await expect(
      createPendingOrder({
        userId: user.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-coupon-percent-100",
        couponCode: coupon.code,
      }),
    ).rejects.toThrow(/covers the full order/i);

    await expectNoOrderRows();
    expect(
      (await testPrisma.coupon.findUniqueOrThrow({ where: { code: coupon.code } }))
        .usedCount,
    ).toBe(0);
  });

  it("normalizes a lowercase coupon code before snapshotting", { timeout: 60000 }, async () => {
    const user = await createUser();
    const { variant } = await createVariant({ onHand: 5, priceCents: 2000 });
    const coupon = await createCoupon({ percentOff: 10 });

    const result = await createPendingOrder({
      userId: user.id,
      items: [{ variantId: variant.id, quantity: 1 }],
      shipping: SHIPPING,
      idempotencyKey: "key-coupon-lowercase",
      couponCode: coupon.code.toLowerCase(),
    });

    const order = await testPrisma.order.findUniqueOrThrow({
      where: { id: result.orderId },
    });
    expect(order.couponCode).toBe(coupon.code);
    expect(order.discountCents).toBe(200);
  });

  it("rejects an unknown coupon without creating any rows", { timeout: 60000 }, async () => {
    const user = await createUser();
    const { variant } = await createVariant({ onHand: 5 });

    await expect(
      createPendingOrder({
        userId: user.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-coupon-unknown",
        couponCode: "NOPE",
      }),
    ).rejects.toThrow(/not valid/i);

    await expectNoOrderRows();
  });

  it("rejects an exhausted coupon without creating any rows", { timeout: 60000 }, async () => {
    const user = await createUser();
    const { variant } = await createVariant({ onHand: 5 });
    const coupon = await createCoupon({ maxUses: 1, usedCount: 1 });

    await expect(
      createPendingOrder({
        userId: user.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-coupon-exhausted",
        couponCode: coupon.code,
      }),
    ).rejects.toThrow(/limit|uses/i);

    await expectNoOrderRows();
    expect(
      (await testPrisma.coupon.findUniqueOrThrow({ where: { code: coupon.code } }))
        .usedCount,
    ).toBe(1);
  });

  it("lets exactly one of two concurrent checkouts consume the last coupon use", { timeout: 60000 }, async () => {
    const firstUser = await createUser();
    const secondUser = await createUser();
    const { variant } = await createVariant({ onHand: 5, priceCents: 2000 });
    const coupon = await createCoupon({ percentOff: 10, maxUses: 1 });

    const results = await Promise.allSettled([
      createPendingOrder({
        userId: firstUser.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-coupon-race-a",
        couponCode: coupon.code,
      }),
      createPendingOrder({
        userId: secondUser.id,
        items: [{ variantId: variant.id, quantity: 1 }],
        shipping: SHIPPING,
        idempotencyKey: "key-coupon-race-b",
        couponCode: coupon.code,
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(String((rejected[0] as PromiseRejectedResult).reason)).toMatch(
      /limit|uses/i,
    );

    expect(await testPrisma.order.count()).toBe(1);
    expect(
      (await testPrisma.coupon.findUniqueOrThrow({ where: { code: coupon.code } }))
        .usedCount,
    ).toBe(1);
  });
});
