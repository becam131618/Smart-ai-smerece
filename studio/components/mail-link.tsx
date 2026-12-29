"use client";
import { useEffect } from "react";

export function MailLink() {
  useEffect(()=>{
    const code=new URLSearchParams(location.hash.slice(1)).get("token");
    if(!code) return;
    history.replaceState(null,"",location.pathname+location.search);
    const input=document.querySelector<HTMLInputElement>(".auth details input[name=code]");
    if(input && /^[\w-]{20,256}$/.test(code)){
      input.value=code;
      input.closest("details")?.setAttribute("open","");
      input.form?.querySelector<HTMLInputElement>("input[type=email]")?.focus();
    }
  },[]);
  return null;
}
