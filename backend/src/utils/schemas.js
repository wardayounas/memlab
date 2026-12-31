const { z } = require("zod");

const ALGORITHMS = {
  allocation: ["first_fit", "best_fit", "worst_fit", "next_fit"],
  replacement: ["fifo", "lru", "optimal", "clock"],
};
const MAX_MEMORY = 1048576;
const MAX_FRAMES = 10;

const whole = (min, max) => z.int().min(min).max(max);
const processName = z.string().regex(/^[A-Za-z0-9_-]{1,12}$/, "Use 1 to 12 letters, digits, - or _");

const allocation = z
  .strictObject({
    module: z.literal("allocation"),
    algorithm: z.enum(ALGORITHMS.allocation),
    memorySize: whole(1, MAX_MEMORY).optional(),
    layout: z
      .array(z.strictObject({ size: whole(1, MAX_MEMORY), process: processName.optional() }))
      .min(1)
      .max(50)
      .optional(),
    operations: z
      .array(
        z.discriminatedUnion("type", [
          z.strictObject({ type: z.literal("allocate"), process: processName, size: whole(1, MAX_MEMORY) }),
          z.strictObject({ type: z.literal("free"), process: processName }),
        ])
      )
      .min(1)
      .max(100),
  })
  .refine((workload) => (workload.memorySize === undefined) !== (workload.layout === undefined), {
    message: "Give either a memory size or a starting layout",
  });

const paging = z.strictObject({
  module: z.literal("paging"),
  pageSize: whole(2, 65536).refine((size) => Number.isInteger(Math.log2(size)), "Must be a power of two"),
  tlbSize: whole(1, 16),
  pageTable: z.array(whole(0, 65535).nullable()).min(1).max(256),
  addresses: z.array(whole(0, 2147483647)).min(1).max(100),
});

const replacement = z.strictObject({
  module: z.literal("replacement"),
  algorithm: z.enum(ALGORITHMS.replacement),
  frames: whole(1, MAX_FRAMES),
  references: z.array(whole(0, 9999)).min(1).max(500),
});

const workload = z.discriminatedUnion("module", [allocation, paging, replacement]);
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address").max(255));

module.exports = {
  ALGORITHMS,
  MAX_FRAMES,
  simulation: z.strictObject({ workload }),
  comparison: z.strictObject({ workload: z.discriminatedUnion("module", [allocation, replacement]) }),
  sweep: z.strictObject({ workload: replacement }),
  scenario: z.strictObject({ name: z.string().trim().min(1).max(80), workload }),
  register: z.strictObject({
    name: z.string().trim().min(1, "Enter your name").max(100),
    email,
    password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters"),
  }),
  login: z.strictObject({ email, password: z.string().min(1).max(72) }),
};
