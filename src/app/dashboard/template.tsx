export default function DashboardTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-0 animate-in fade-in duration-150 motion-reduce:animate-none">
      {children}
    </div>
  );
}
