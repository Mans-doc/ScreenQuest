import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getQuestionsForGradeAndDay } from "@/services/quiz.service";
import { calculateTimerStatus } from "@/services/session.service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { code: string } }
) {
  try {
    const code = params.code.toUpperCase();
    const family = await prisma.family.findUnique({
      where: { code },
      include: {
        passcodes: { orderBy: { dayNumber: "asc" } },
        submissions: { orderBy: { submittedAt: "desc" } },
        dailyLogs: { orderBy: { dayNumber: "asc" } },
      },
    });

    if (!family) {
      return NextResponse.json(
        { error: `Family with code '${code}' not found.` },
        { status: 404 }
      );
    }

    const currentDay = family.currentDay;
    const todayPasscodeRecord = family.passcodes.find(
      (p) => p.dayNumber === currentDay
    ) ?? {
      dayNumber: currentDay,
      passcode: "1234",
      earnedMinutes: 0,
      unlockedAt: null,
    };

    const todayLog = family.dailyLogs.find((l) => l.dayNumber === currentDay);
    const parentBypassedToday = todayLog?.parentBypassed ?? false;

    const timerStatus = calculateTimerStatus(
      {
        passcode: todayPasscodeRecord.passcode,
        earnedMinutes: todayPasscodeRecord.earnedMinutes,
        unlockedAt: todayPasscodeRecord.unlockedAt,
      },
      parentBypassedToday
    );

    const todaySubmissions = family.submissions.filter(
      (s) => s.dayNumber === currentDay
    );

    const questions = getQuestionsForGradeAndDay(
      family.childGrade,
      currentDay
    ).map((q) => ({
      id: q.id,
      questionIndex: q.questionIndex,
      subject: q.subject,
      prompt: q.prompt,
      options: q.options,
    }));

    return NextResponse.json({
      family,
      currentDay,
      timerStatus,
      todayPasscode: todayPasscodeRecord,
      todayLog: todayLog ?? null,
      todaySubmissions,
      questions,
    });
  } catch (error) {
    console.error("Error fetching family data:", error);
    return NextResponse.json(
      { error: "Failed to load family portal data." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { code: string } }
) {
  try {
    const code = params.code.toUpperCase();
    const body = await req.json();

    const family = await prisma.family.findUnique({ where: { code } });
    if (!family) {
      return NextResponse.json({ error: "Family not found" }, { status: 404 });
    }

    // Update currentDay or childGrade if provided
    if (
      typeof body.currentDay === "number" ||
      typeof body.childGrade === "number"
    ) {
      await prisma.family.update({
        where: { id: family.id },
        data: {
          ...(typeof body.currentDay === "number"
            ? { currentDay: Math.min(7, Math.max(1, body.currentDay)) }
            : {}),
          ...(typeof body.childGrade === "number"
            ? { childGrade: Math.min(4, Math.max(2, body.childGrade)) }
            : {}),
        },
      });
    }

    // Update 7-day passcodes if provided: [{ dayNumber: 1, passcode: "4829" }, ...]
    if (Array.isArray(body.passcodes)) {
      for (const item of body.passcodes) {
        if (
          typeof item.dayNumber === "number" &&
          typeof item.passcode === "string" &&
          /^\d{4}$/.test(item.passcode.trim())
        ) {
          await prisma.dailyPasscode.upsert({
            where: {
              familyId_dayNumber: {
                familyId: family.id,
                dayNumber: item.dayNumber,
              },
            },
            update: { passcode: item.passcode.trim() },
            create: {
              familyId: family.id,
              dayNumber: item.dayNumber,
              passcode: item.passcode.trim(),
              earnedMinutes: 0,
            },
          });
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error updating family settings:", error);
    return NextResponse.json(
      { error: "Failed to update family settings" },
      { status: 500 }
    );
  }
}

