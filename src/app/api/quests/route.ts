import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getQuestionsForGradeAndDay,
  gradeQuizSubmission,
} from "@/services/quiz.service";
import {
  applyQuestApprovalToSession,
  getQuestRewardMinutes,
  QuestType,
} from "@/services/session.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { familyCode, type, selectedIndices, mediaDataUrl, notes } = body as {
      familyCode: string;
      type: QuestType;
      selectedIndices?: number[];
      mediaDataUrl?: string;
      notes?: string;
    };

    if (!familyCode || !type) {
      return NextResponse.json(
        { error: "familyCode and quest type are required." },
        { status: 400 }
      );
    }

    const family = await prisma.family.findUnique({
      where: { code: familyCode.toUpperCase() },
      include: { passcodes: true },
    });

    if (!family) {
      return NextResponse.json({ error: "Family not found." }, { status: 404 });
    }

    const dayNumber = family.currentDay;

    // 1. Handle Interactive 5-Question Quiz (Auto-graded immediately)
    if (type === "QUIZ") {
      const questions = getQuestionsForGradeAndDay(
        family.childGrade,
        dayNumber
      );
      const gradeResult = gradeQuizSubmission(
        questions,
        Array.isArray(selectedIndices) ? selectedIndices : []
      );

      // Remove previous rejected quiz attempts for today so history stays clean
      const existingApproved = await prisma.questSubmission.findFirst({
        where: {
          familyId: family.id,
          dayNumber,
          type: "QUIZ",
          status: "APPROVED",
        },
      });

      if (!existingApproved) {
        await prisma.questSubmission.deleteMany({
          where: {
            familyId: family.id,
            dayNumber,
            type: "QUIZ",
          },
        });

        await prisma.questSubmission.create({
          data: {
            familyId: family.id,
            dayNumber,
            type: "QUIZ",
            status: gradeResult.status,
            score: gradeResult.score,
            rewardMinutes: gradeResult.rewardMinutes,
            notes: `Scored ${gradeResult.score}/${gradeResult.total}`,
            verifiedAt: gradeResult.passed ? new Date() : null,
          },
        });

        if (gradeResult.passed) {
          const currentPasscode = family.passcodes.find(
            (p) => p.dayNumber === dayNumber
          );
          const nextState = applyQuestApprovalToSession(
            {
              passcode: currentPasscode?.passcode ?? "1234",
              earnedMinutes: currentPasscode?.earnedMinutes ?? 0,
              unlockedAt: currentPasscode?.unlockedAt ?? null,
            },
            "QUIZ"
          );

          await prisma.dailyPasscode.upsert({
            where: {
              familyId_dayNumber: {
                familyId: family.id,
                dayNumber,
              },
            },
            update: {
              earnedMinutes: nextState.earnedMinutes,
              unlockedAt: nextState.unlockedAt,
            },
            create: {
              familyId: family.id,
              dayNumber,
              passcode: nextState.passcode,
              earnedMinutes: nextState.earnedMinutes,
              unlockedAt: nextState.unlockedAt,
            },
          });
        }
      }

      return NextResponse.json({
        ok: true,
        gradeResult,
      });
    }

    // 2. Handle Voice Summary (READING_VOICE) or Clean Desk Photo (DESK_PHOTO)
    const rewardMinutes = getQuestRewardMinutes(type);

    // Replace any existing non-approved submission for this quest type today
    await prisma.questSubmission.deleteMany({
      where: {
        familyId: family.id,
        dayNumber,
        type,
        status: { in: ["PENDING", "REJECTED"] },
      },
    });

    const submission = await prisma.questSubmission.create({
      data: {
        familyId: family.id,
        dayNumber,
        type,
        status: "PENDING",
        mediaDataUrl: mediaDataUrl ?? null,
        notes:
          notes ??
          (type === "READING_VOICE"
            ? "30-second reading summary submitted"
            : "Clean study desk photo submitted"),
        rewardMinutes,
      },
    });

    return NextResponse.json({
      ok: true,
      submission,
    });
  } catch (error) {
    console.error("Error submitting quest:", error);
    return NextResponse.json(
      { error: "Failed to submit quest." },
      { status: 500 }
    );
  }
}

