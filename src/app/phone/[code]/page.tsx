import React from "react";
import { ChildPhoneOS } from "@/components/child/ChildPhoneOS";

export default function PhoneFamilyAppPage({
  params,
}: {
  params: { code: string };
}) {
  return <ChildPhoneOS initialCode={params.code} />;
}

