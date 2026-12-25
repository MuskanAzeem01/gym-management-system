import { Suspense } from "react";
import MemberDetailsClient from "@/app/dashboard/members/[id]/MemberDetailsClient";

interface MemberDetailsPageProps {
    params: Promise<{
        id: string;
    }>;
}

async function MemberDetailsContent({
    params,
}: MemberDetailsPageProps) {
    const { id } = await params;

    return <MemberDetailsClient memberId={id} />;
}

function LoadingFallback() {
    return (
        <main className="min-h-screen bg-[#15191f] px-5 py-10 text-white">
            <div className="mx-auto max-w-5xl">
                <p className="text-gray-400">
                    Loading member details...
                </p>
            </div>
        </main>
    );
}

export default function MemberDetailsPage({
    params,
}: MemberDetailsPageProps) {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <MemberDetailsContent params={params} />
        </Suspense>
    );
}