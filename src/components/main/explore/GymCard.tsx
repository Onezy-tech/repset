type Gym = {
  id: string;
  name: string;
  address?: string;
};

export default function GymCard({ gym }: { gym: Gym }) {
  return (
    <div className="p-4 border rounded hover:shadow transition">
      <h3 className="text-lg font-bold">{gym.name}</h3>
      {gym.address && (
        <p className="text-sm text-gray-600">{gym.address}</p>
      )}
    </div>
  );
}
