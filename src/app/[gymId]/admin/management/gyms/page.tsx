import WrappedGymsPage from "@/components/admin/management/gym/GymsPage";

interface Props {
  params: Promise<{ gymId: string }>;
}

const page = async ({ params }: Props) => {
  const { gymId } = await params;

  return <WrappedGymsPage gymId={gymId} />;
};

export default page;
