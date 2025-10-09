// import { prisma } from "@/db";

// export async function getUserIdFromCreatorIdFromCreator({
//   creatorId: string,
// }: {
//   creatorId: string;
// }) {
//   try {
//     const user = await prisma.adminProfile.findUnique({
//       where: { id: creatorId },
//       select: { id: true },
//     });

//     return user ? user.id : null;
//   } catch (error) {
//     process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching user ID from creator ID:", error);
//     return null;
//   }
// }
