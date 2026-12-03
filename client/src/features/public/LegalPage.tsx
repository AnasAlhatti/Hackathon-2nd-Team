export default function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const title = kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service'
  return (
    <section className="py-16">
      <div className="wrap max-w-3xl">
        <h1 className="text-4xl font-bold text-ink">{title}</h1>
        <p className="mt-2 text-sm text-muted">Draft for the hackathon prototype. The final text will be written before launch.</p>
        <div className="mt-8 space-y-5 text-[15px] leading-relaxed text-ink/85">
          {kind === 'privacy' ? (
            <>
              <p>LIVO stores the information you give when you register: your name, email, phone and saved location.</p>
              <p>
                Organizations you apply to can see your full profile, including your email and phone, so they can contact you about the task. There is no
                public volunteer page.
              </p>
              <p>Your current location is asked for when you open the map and is never saved.</p>
              <p>Questions you ask the task assistant are not stored.</p>
            </>
          ) : (
            <>
              <p>Organizations must be approved before publishing tasks and are responsible for the accuracy of their task details.</p>
              <p>Volunteer hours are recorded only through QR attendance confirmed by the organization.</p>
              <p>LIVO may suspend organizations or tasks that break the platform rules. Suspension cancels open applications.</p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
