import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      familyCode,
      dayNumber,
      conflictFreeExit,
      parentBypassed,
      notes,
      wtpCommitted,
      wtpPlan,
    } = body as {
      familyCode: string;
      dayNumber?: number;
      conflictFreeExit?: boolean;
      parentBypassed?: boolean;
      notes?: string;
      wtpCommitted?: boolean;
      wtpPlan?: string | null;
    };

    if (!familyCode) {
      return NextResponse.json(
        { error: "familyCode is required." },
        { status: 400 }
      );
    }

    const family = await prisma.family.findUnique({
      where: { code: familyCode.toUpperCase() },
    });

    if (!family) {
      return NextResponse.json({ error: "Family not found." }, { status: 404 });
    }

    // 1. Handle Day 7 Subscription / Deposit WTP commitment update if present
    if (typeof wtpCommitted === "boolean") {
      const updatedFamily = await prisma.family.update({
        where: { id: family.id },
        data: {
          wtpCommitted,
          wtpPlan: wtpCommitted ? wtpPlan ?? "3,500 KZT/month Unlimited Family Plan" : null,
        },
      });
      return NextResponse.json({
        ok: true,
        family: updatedFamily,
      });
    }

    // 2. Handle Daily 20:30 Evening Check-in log
    const targetDay = dayNumber ?? family.currentDay;
    const dailyLog = await prisma.dailyLog.upsert({
      where: {
        familyId_dayNumber: {
          familyId: family.id,
          dayNumber: targetDay,
        },
      },
      update: {
        conflictFreeExit: conflictFreeExit ?? true,
        parentBypassed: parentBypassed ?? false,
        notes: notes ?? null,
        loggedAt: new Date(),
      },
      create: {
        familyId: family.id,
        dayNumber: targetDay,
        conflictFreeExit: conflictFreeExit ?? true,
        parentBypassed: parentBypassed ?? false,
        notes: notes ?? null,
        loggedAt: new Date(),
      },
    });

    return NextResponse.json({
      ok: true,
      dailyLog,
    });
  } catch (error) {
    console.error("Error saving evening check-in / WTP:", error);
    return NextResponse.json(
      { error: "Failed to save check-in." },
      { status: 500 }
    );
  }
}

