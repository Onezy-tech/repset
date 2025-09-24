import { Metadata } from 'next';
import BridgeInstallation from '@/components/admin/bridge/BridgeInstallation';

interface Props {
  params: Promise<{
    gymId: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Bridge Installation | Gym Admin',
  description: 'Install and configure the Gym Door Bridge service',
};

export default async function BridgeInstallationPage({ params }: Props) {
  const { gymId } = await params;

  return (
    <div className="container mx-auto py-6 px-4">
      <BridgeInstallation gymId={gymId} />
    </div>
  );
}