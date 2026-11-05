import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { familyCode, reason } = body as {
      familyCode: string;
      reason?: string;
    };

    if (!familyCode) {
      return NextResponse.json(
        { error: "familyCode is required." },
        { status: 400 }
      );
    }

    const family = await prisma.family.findUnique({
      where: { code: familyCode.toUpperCase() },
      include: { passcodes: true, dailyLogs: true },
    });

    if (!family) {
      return NextResponse.json({ error: "Family not found." }, { status: 404 });
    }

    const dayNumber = family.currentDay;
    const now = new Date();
    const existingPasscode = family.passcodes.find(
      (p) => p.dayNumber === dayNumber
    );
    const existingLog = family.dailyLogs.find((l) => l.dayNumber === dayNumber);

    // 1. Unlock today's passcode immediately so parent can hand over code during busy work call
    const passcodeRecord = await prisma.dailyPasscode.upsert({
      where: {
        familyId_dayNumber: {
          familyId: family.id,
          dayNumber,
        },
      },
      update: {
        earnedMinutes: Math.max(30, existingPasscode?.earnedMinutes ?? 0),
        unlockedAt: existingPasscode?.unlockedAt ?? now,
      },
      create: {
        familyId: family.id,
        dayNumber,
        passcode: existingPasscode?.passcode ?? "4829",
        earnedMinutes: 30,
        unlockedAt: now,
      },
    });

    // 2. Automatically log parentBypassed = true in DailyLog so PBR telemetry is accurate
    const dailyLog = await prisma.dailyLog.upsert({
      where: {
        familyId_dayNumber: {
          familyId: family.id,
          dayNumber,
        },
      },
      update: {
        parentBypassed: true,
        notes: reason
          ? `Emergency Bypass: ${reason}`
          : existingLog?.notes ?? "Emergency Unlock clicked during busy work call",
        loggedAt: now,
      },
      create: {
        familyId: family.id,
        dayNumber,
        conflictFreeExit: existingLog?.conflictFreeExit ?? false,
        parentBypassed: true,
        notes:
          reason ?? "Emergency Unlock (Bypass Rules) triggered by parent",
        loggedAt: now,
      },
    });

    return NextResponse.json({
      ok: true,
      passcode: passcodeRecord.passcode,
      dailyLog,
    });
  } catch (error) {
    console.error("Error logging emergency bypass:", error);
    return NextResponse.json(
      { error: "Failed to execute emergency unlock." },
      { status: 500 }
    );
  }
}

