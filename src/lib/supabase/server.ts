import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";
import { authWriteWithoutRedirect } from "./auth-write-fetch";
export async function createClient(options?: { rejectAuthWriteRedirect?: boolean }){
  const cookieStore=await cookies();
  const{url,key}=supabaseConfig();
  return createServerClient(url,key,{...(options?.rejectAuthWriteRedirect ? { global: { fetch: authWriteWithoutRedirect(url) } } : {}),cookies:{
    getAll(){return cookieStore.getAll()},
    setAll(values){try{values.forEach(({name,value,options})=>cookieStore.set(name,value,options))}catch{/* Proxy refreshes cookies for Server Components. */}}
  }});
}
