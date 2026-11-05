import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  applyQuestApprovalToSession,
  QuestType,
} from "@/services/session.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { submissionId, action, feedbackNote } = body as {
      submissionId: string;
      action: "APPROVE" | "REJECT";
      feedbackNote?: string;
    };

    if (!submissionId || !["APPROVE", "REJECT"].includes(action)) {
      return NextResponse.json(
        { error: "submissionId and valid action (APPROVE | REJECT) required." },
        { status: 400 }
      );
    }

    const submission = await prisma.questSubmission.findUnique({
      where: { id: submissionId },
      include: {
        family: {
          include: { passcodes: true },
        },
      },
    });

    if (!submission) {
      return NextResponse.json(
        { error: "Submission not found." },
        { status: 404 }
      );
    }

    const now = new Date();
    const isApprove = action === "APPROVE";

    // Privacy by design: auto-delete raw child audio/photo mediaDataUrl upon verification
    const updatedSubmission = await prisma.questSubmission.update({
      where: { id: submission.id },
      data: {
        status: isApprove ? "APPROVED" : "REJECTED",
        mediaDataUrl: null,
        verifiedAt: now,
        notes: isApprove
          ? `${submission.notes ? submission.notes + " • " : ""}Verified & raw media wiped for privacy`
          : feedbackNote ?? "Please try again and make sure audio/photo is clear!",
      },
    });

    if (isApprove) {
      const currentPasscode = submission.family.passcodes.find(
        (p) => p.dayNumber === submission.dayNumber
      );

      const nextState = applyQuestApprovalToSession(
        {
          passcode: currentPasscode?.passcode ?? "1234",
          earnedMinutes: currentPasscode?.earnedMinutes ?? 0,
          unlockedAt: currentPasscode?.unlockedAt ?? null,
        },
        submission.type as QuestType,
        now
      );

      await prisma.dailyPasscode.upsert({
        where: {
          familyId_dayNumber: {
            familyId: submission.familyId,
            dayNumber: submission.dayNumber,
          },
        },
        update: {
          earnedMinutes: nextState.earnedMinutes,
          unlockedAt: nextState.unlockedAt,
        },
        create: {
          familyId: submission.familyId,
          dayNumber: submission.dayNumber,
          passcode: nextState.passcode,
          earnedMinutes: nextState.earnedMinutes,
          unlockedAt: nextState.unlockedAt,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      submission: updatedSubmission,
    });
  } catch (error) {
    console.error("Error verifying quest submission:", error);
    return NextResponse.json(
      { error: "Failed to verify submission." },
      { status: 500 }
    );
  }
}

