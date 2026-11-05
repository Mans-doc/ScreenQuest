import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildExperimentTelemetry,
  generateMetricsCsv,
} from "@/services/metrics.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const format = req.nextUrl.searchParams.get("format");

    const [families, submissions, logs] = await Promise.all([
      prisma.family.findMany({
        orderBy: { code: "asc" },
        include: {
          passcodes: { orderBy: { dayNumber: "asc" } },
        },
      }),
      prisma.questSubmission.findMany({
        orderBy: { submittedAt: "desc" },
        include: {
          family: {
            select: {
              code: true,
              parentName: true,
              childName: true,
              childGrade: true,
            },
          },
        },
      }),
      prisma.dailyLog.findMany({
        orderBy: { loggedAt: "desc" },
      }),
    ]);

    const telemetry = buildExperimentTelemetry(families, submissions, logs);

    if (format === "csv") {
      const csv = generateMetricsCsv(telemetry);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="screenquest-telemetry-report.csv"`,
        },
      });
    }

    const pendingQueue = submissions.filter(
      (s) => s.status === "PENDING" && s.type !== "QUIZ"
    );
    const recentlyVerified = submissions
      .filter((s) => s.status !== "PENDING" && s.type !== "QUIZ")
      .slice(0, 8);

    return NextResponse.json({
      telemetry,
      pendingQueue,
      recentlyVerified,
      families,
    });
  } catch (error) {
    console.error("Error computing telemetry metrics:", error);
    return NextResponse.json(
      { error: "Failed to compute telemetry metrics." },
      { status: 500 }
    );
  }
}

