export async function findAmenities(ctx: { prisma: any }) {
  return ctx.prisma.gymAmenity.findMany();
}
