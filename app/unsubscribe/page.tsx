import { UnsubscribeForm } from "@/app/unsubscribe/unsubscribe-form";

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;

  return (
    <main className="simple-page">
      <UnsubscribeForm token={token} />
    </main>
  );
}
