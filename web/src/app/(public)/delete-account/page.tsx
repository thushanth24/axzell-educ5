import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { ta } from "@/constants/tamil";
import { readSupportEmail } from "../../../../../shared/app-information";

export const metadata: Metadata = { title: ta.deleteAccount };

export default function DeleteAccountPage() {
  const email = readSupportEmail(process.env.ACADEMY_SUPPORT_EMAIL);
  const mailto = `mailto:${email}?subject=${encodeURIComponent("Axzell Education account deletion request")}`;

  return (
    <>
      <PortalHero title={ta.deleteAccount} intro="Axzell Education" icon={ShieldCheck} />
      <PageContainer className="portal-content">
        <div className="app-information">
          <section lang="ta">
            <h2>மின்னஞ்சல் மூலம் கணக்கு நீக்கத்தைக் கோருங்கள்</h2>
            <p>கணக்கில் பயன்படுத்திய கைபேசி இலக்கத்தை மின்னஞ்சலில் குறிப்பிடுங்கள். தனியாக வழங்கப்பட்ட தினசரிக் கணிதக் கணக்காக இருந்தால், அதற்கான உள்நுழைவு மின்னஞ்சலைக் குறிப்பிடுங்கள்.</p>
            <p>கணக்கு உங்களுடையது என்பதை உறுதிசெய்த பிறகு, கணக்கையும் அதனுடன் இணைந்த மாணவர் பதிவுகளையும் நீக்குவோம். கடவுச்சொல் அல்லது உள்நுழைவுக் குறியீட்டை மின்னஞ்சலில் அனுப்ப வேண்டாம்.</p>
          </section>
          <p><a href={mailto}>{email}</a></p>
          <section lang="en">
            <h2>Request account deletion by email</h2>
            <p>Email {email} with the phone number used to sign in. For a separately issued Daily Mathematics account, include its sign-in email. We verify account ownership before deleting the account and its associated student records. Keep your password and sign-in codes private.</p>
          </section>
          <Link href="/privacy">{ta.privacy}</Link>
        </div>
      </PageContainer>
    </>
  );
}
