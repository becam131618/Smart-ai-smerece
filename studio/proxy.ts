import {NextRequest,NextResponse} from "next/server";
import {labMode} from "./lib/auth-provider";
import {serverAuth} from "./lib/ssr";
import type {SetAllCookies} from "@supabase/ssr";

export async function proxy(request:NextRequest){
  if(!labMode()) return NextResponse.next();
  request.cookies.delete("verified_access");
  const changes:Parameters<SetAllCookies>[0]=[];
  if(request.cookies.has("studio_session")){
    const auth=serverAuth({
      getAll:()=>request.cookies.getAll(),
      setAll(items){
        for(const item of items) request.cookies.set(item.name,item.value);
        changes.push(...items);
      }
    }).auth;
    try{
      const {data:{user}}=await auth.getUser();
      if(user?.email_confirmed_at){
        const {data:{session}}=await auth.getSession();
        if(session) request.cookies.set("verified_access",session.access_token);
      }
    } catch {return new NextResponse(null,{status:503,headers:{"Cache-Control":"no-store"}})}
  }
  const response=NextResponse.next({request:{headers:request.headers}});
  for(const {name,value,options} of changes)
    response.cookies.set(name,value,{...options,httpOnly:true,maxAge:value?600:0});
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
export const config={matcher:["/office/:path*","/owner/:path*","/storefront/:path*"]};
