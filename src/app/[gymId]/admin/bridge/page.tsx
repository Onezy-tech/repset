import { Metadata } from 'next';
import MasterBridgeManagement from '@/components/admin/bridge/MasterBridgeManagement';

interface Props {
  params: Promise<{
    gymId: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Bridge Management | Gym Admin',
  description: 'Manage IoT bridge deployment and connected devices',
};

export default async function BridgeManagementPage({ params }: Props) {
  const { gymId } = await params;

  return (
    <div className="container mx-auto py-6 px-4">
      <MasterBridgeManagement gymId={gymId} />
    </div>
  );
}
