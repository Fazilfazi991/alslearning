"use client";
import { useState } from "react";
import Link from "next/link";
import navigationStyle from "@/components/shared/portal-navigation.module.css";
import { usePathname } from "next/navigation";
import { BookOpen, CircleHelp, ClipboardCheck, FileText, Home, Landmark, Menu, Radio, UserCircle, Users, X } from "lucide-react";
import { ALSLogo } from "@/components/shared/als-logo";
import { useAuthorIdentity } from "@/components/admin/author-identity";
import { LogoutButton } from "@/components/shared/logout-button";

const sections = [
  { href: "/teacher", label: "Dashboard", Icon: Home },
  { href: "/teacher/courses", label: "My Courses", Icon: BookOpen },
  { href: "/teacher/students", label: "Students", Icon: Users },
  { href: "/teacher/live-classes", label: "Live Classes", Icon: Radio },
  { href: "/teacher/question-bank", label: "Question Bank", Icon: Landmark },
  { href: "/teacher/assessments", label: "Assessments", Icon: ClipboardCheck },
  { href: "/teacher/content", label: "Study Materials", Icon: FileText },
  { href: "/teacher/profile", label: "Profile", Icon: UserCircle },
  { href: "/teacher/help", label: "Help", Icon: CircleHelp },
] as const;
const active = (path:string,href:string) => href === "/teacher" ? path === href : path.startsWith(href);

export function TeacherShell({children,title}:{children:React.ReactNode;title:string}) {
  const path=usePathname()||"/teacher";
  const [open,setOpen]=useState(false);
  const account=useAuthorIdentity();
  return <div className="min-h-screen bg-[#faf8ff] pb-20 lg:pb-0"><aside className={navigationStyle.sidebar + " fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto border-r border-[#ead1da] bg-[#faf8ff] p-4 lg:flex"}><ALSLogo/><nav className="mt-5 space-y-0" aria-label="Teacher navigation">{sections.map(({href,label,Icon})=><Link key={href} href={href} aria-current={active(path,href)?"page":undefined} className={`flex min-h-11 lg:min-h-9 items-center gap-3 rounded-lg px-3 text-sm font-semibold ${active(path,href)?"bg-brand/10 text-brand":"text-[#51424a] hover:bg-brand/5 hover:text-brand"}`}><Icon size={18}/>{label}</Link>)}</nav></aside><div className="lg:pl-60"><header aria-label={title} className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#ead1da] bg-[#faf8ff] px-4 sm:px-6"><strong className="text-sm font-semibold text-muted">ALS Teacher</strong><div className="flex min-w-0 items-center gap-3"><div className="hidden min-w-0 text-right sm:block"><p className="max-w-56 truncate text-xs font-semibold">{account?.email || account?.full_name || "Teacher"}</p><p className="text-[11px] text-muted">Teacher</p></div><LogoutButton className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-bold"/></div></header><main className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</main></div><nav className={navigationStyle.mobile + " fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"} aria-label="Mobile teacher navigation">{sections.slice(0,4).map(({href,label,Icon})=><Link key={href} href={href} aria-current={active(path,href)?"page":undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active(path,href)?"bg-brand/10 text-brand":"text-[#51424a]"}`}><Icon size={20}/>{label.split(" ")[0]}</Link>)}<button onClick={()=>setOpen(true)} className="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold"><Menu size={20}/>More</button></nav>{open&&<div className="fixed inset-0 z-50 bg-black/35 lg:hidden" onClick={()=>setOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="teacher-more-title" className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-5" onClick={event=>event.stopPropagation()}><div className="flex items-center justify-between"><h2 id="teacher-more-title" className="text-lg font-bold">More</h2><button onClick={()=>setOpen(false)} aria-label="Close menu" className="grid h-11 w-11 place-items-center"><X/></button></div><nav className="mt-4 grid grid-cols-2 gap-2">{sections.slice(4).map(({href,label,Icon})=><Link key={href} href={href} onClick={()=>setOpen(false)} aria-current={active(path,href)?"page":undefined} className={`flex min-h-12 items-center gap-2 rounded-lg border p-3 text-sm font-bold ${active(path,href)?"bg-brand/10 text-brand":"hover:bg-brand/5 hover:text-brand"}`}><Icon size={18}/>{label}</Link>)}</nav></section></div>}</div>;
}
