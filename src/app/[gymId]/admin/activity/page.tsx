
import ActivityPageComplete from "@/components/admin/activity/ActivityPageComplete";

interface Props {
    params: Promise<{
        gymId: string;
    }>;
}

export default async function AdminActivityPage({ params }: Props) {
    const { gymId } = await params;

    return <ActivityPageComplete gymId={gymId} />;
}