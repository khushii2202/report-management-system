import prisma from "../client/prisma";

export async function getSummary(tenantId: string, days: number = 30) {
  // Aggregate total files and total storage used
  const aggregation = await prisma.file.aggregate({
    where: { tenantId, deletedAt: null },
    _count: { id: true },
    _sum: { sizeBytes: true },
  });

  // Group files by status
  const statusGroup = await prisma.file.groupBy({
    by: ["status"],
    where: { tenantId, deletedAt: null },
    _count: { id: true },
  });

  const filesPerStatus = statusGroup.reduce(
    (acc, curr) => {
      acc[curr.status] = curr._count.id;
      return acc;
    },
    {} as Record<string, number>,
  );

  // Count files uploaded this week
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const filesThisWeek = await prisma.file.count({
    where: {
      tenantId,
      deletedAt: null,
      createdAt: { gte: oneWeekAgo },
    },
  });

  // Users count
  const activeUsers = await prisma.user.count({
    where: { tenantId },
  });

  // Jobs queued (pending)
  const jobsQueued = await prisma.job.count({
    where: { tenantId, status: "pending" },
  });

  // Dynamic days breakdown
  const targetDateAgo = new Date();
  targetDateAgo.setDate(targetDateAgo.getDate() - days);
  
  const filesLastPeriod = await prisma.file.findMany({
    where: {
      tenantId,
      deletedAt: null,
      createdAt: { gte: targetDateAgo }
    },
    select: { createdAt: true }
  });

  const filesPerDayMap = filesLastPeriod.reduce((acc, file) => {
    const dateStr = file.createdAt.toISOString().split('T')[0];
    acc[dateStr] = (acc[dateStr] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const filesPerDay = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    filesPerDay.push({ date: dateStr, count: filesPerDayMap[dateStr] || 0 });
  }

  return {
    totalFiles: aggregation._count.id,
    totalStorageBytes: aggregation._sum.sizeBytes || 0,
    filesPerStatus,
    filesThisWeek,
    activeUsers,
    jobsQueued,
    filesPerDay,
  };
}
