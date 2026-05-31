export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-svh flex items-center justify-center bg-[#f4f6fb] p-4">
      {children}
    </div>
  );
}
