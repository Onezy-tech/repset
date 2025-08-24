import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Users, MapPin, Calendar, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "./StatusBadge";
import { Gym } from "@/types/types";
import { GymRowActions } from "./GymRowActions";

export function GymTable({
  gyms,
  onView,
  onChangeStatus,
}: {
  gyms: Gym[];
  onView: (id: string) => void;
  onChangeStatus: (gym: Gym) => void;
}) {
  return (
    <>
      {/* Mobile Card View (≤ md) */}
      <div className="space-y-4 md:hidden">
        {gyms.map((gym) => (
          <div
            key={gym.id}
            className="rounded-lg p-4 shadow-sm border"
            style={{
              backgroundColor: "var(--card)",
              color: "var(--card-foreground)",
              borderColor: "var(--border)",
            }}
          >
            <div className="flex justify-between items-start gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-base truncate">{gym.name}</h3>
                <div className="mt-1 flex items-center text-sm opacity-80">
                  <MapPin className="h-3.5 w-3.5 mr-1 flex-shrink-0" />
                  <span className="truncate">{gym.address}</span>
                </div>
              </div>
              <StatusBadge status={gym.status} />
            </div>

            {gym.email && (
              <div className="text-sm opacity-80 mb-2 truncate">
                {gym.email}
              </div>
            )}

            <div className="flex items-center justify-between text-sm opacity-70 mb-3">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>Members</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                <span>{new Date(gym.createdAt).toLocaleDateString()}</span>
              </div>
            </div>

            <div className="text-xs opacity-60 mb-3">
              Creator: {gym.creatorId}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onView(gym.id)}
                className="flex-1"
              >
                <Eye className="h-4 w-4 mr-1" />
                View Details
              </Button>
              <GymRowActions
                gym={gym}
                onChangeStatus={(g, next) =>
                  onChangeStatus({ ...g, status: next as Gym['status'] })
                }
              />
            </div>
          </div>
        ))}
      </div>

      {/* Table View (≥ md) */}
      <div className="hidden md:block">
        <div className="overflow-x-auto">
          {/* table-auto lets columns size dynamically by content */}
          <Table className="table-auto w-full">
            <TableHeader>
              <TableRow>
                <TableHead className="whitespace-nowrap">Gym</TableHead>
                {/* Owner column shows from xl and up */}
                <TableHead className="whitespace-nowrap hidden xl:table-cell">
                  Owner
                </TableHead>
                <TableHead className="whitespace-nowrap">Status</TableHead>
                {/* Members column shows from xl and up */}
                <TableHead className="whitespace-nowrap hidden xl:table-cell">
                  Members
                </TableHead>
                <TableHead className="whitespace-nowrap">Created</TableHead>
                <TableHead className="whitespace-nowrap">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {gyms.map((gym) => (
                <TableRow key={gym.id} className="align-top text-black">
                  {/* Gym */}
                  <TableCell className="max-w-0">
                    <div className="space-y-1">
                      <div className="font-medium truncate">{gym.name}</div>
                      <div className="flex items-center text-sm opacity-80 min-w-0">
                        <MapPin className="h-3.5 w-3.5 mr-1 flex-shrink-0" />
                        <span className="truncate">{gym.address}</span>
                      </div>
                      {gym.email && (
                        <div className="text-sm opacity-80 truncate">
                          {gym.email}
                        </div>
                      )}
                    </div>
                  </TableCell>

                  {/* Owner (lg+) */}
                  <TableCell className="hidden lg:table-cell max-w-0">
                    <div className="space-y-1">
                      <div className="font-medium truncate">{"No Name"}</div>
                      <div className="text-sm opacity-80 truncate">
                        {gym.creatorId}
                      </div>
                    </div>
                  </TableCell>

                  {/* Status */}
                  <TableCell className="whitespace-nowrap">
                    <StatusBadge status={gym.status} />
                  </TableCell>

                  {/* Members (xl+) */}
                  <TableCell className="hidden xl:table-cell whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4 opacity-80" />
                      <span>—</span>
                      {/* plug your count here when ready */}
                      {/* <span>{gym._count?.userRoles ?? 0}</span> */}
                    </div>
                  </TableCell>

                  {/* Created */}
                  <TableCell className="whitespace-nowrap text-sm opacity-80">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(gym.createdAt).toLocaleDateString()}
                    </div>
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onView(gym.id)}
                      >
                        <Eye className="h-4 w-4 mr-1 text-white" />
                        <span className="hidden sm:inline text-white">
                          View
                        </span>
                      </Button>
                      <GymRowActions
                        gym={gym}
                        onChangeStatus={(g, next) =>
                          onChangeStatus({ ...g, status: next as Gym['status'] })
                        }
                        className="text-white"
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
