import { NextRequest } from 'next/server';
import { handleGet, handlePost } from '@/lib/server';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest,ctx:{params:Promise<{action:string}>}) {return handleGet(req,(await ctx.params).action);}
export async function POST(req:NextRequest,ctx:{params:Promise<{action:string}>}) {return handlePost(req,(await ctx.params).action);}
