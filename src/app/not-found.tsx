import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <img src="/logo-green.jpg" alt="ପ୍ରଜାମତ" className="h-16 w-auto" />
      <p className="headline mt-8 text-6xl font-bold text-brand">404</p>
      <h1 className="headline mt-2 text-2xl font-bold">ଏହି ପୃଷ୍ଠା ମିଳିଲା ନାହିଁ</h1>
      <p className="mt-2 text-gray-500">The page you are looking for does not exist or was removed.</p>
      <Link href="/" className="mt-6 rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">
        ମୂଳପୃଷ୍ଠାକୁ ଫେରନ୍ତୁ
      </Link>
    </div>
  );
}
