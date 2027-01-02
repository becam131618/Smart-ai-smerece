import {createServerClient, type CookieMethodsServer} from "@supabase/ssr";
import {labMode} from "./auth-provider";

export function serverAuth(cookies:CookieMethodsServer){
  if(!labMode()) throw Error("Chỉ dùng trên cụm thử");
  const origin="http://127.0.0.1:59999";
  return createServerClient(origin,"local-public-placeholder",{
    cookies,cookieOptions:{name:"studio_access",path:"/",sameSite:"lax",httpOnly:true},
    global:{fetch:async(input,init)=>{
      const url=new URL(input instanceof Request?input.url:String(input));
      if(url.origin!==origin || !url.pathname.startsWith("/auth/v1/")) throw Error("Sai nhà cung cấp");
      url.pathname=url.pathname.slice(8);
      return fetch(url,{...init,redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5000)});
    }}
  });
}
