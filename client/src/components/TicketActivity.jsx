import { useEffect, useState } from "react";
import api from "../services/api";

function TicketActivity({ ticketId }) {
  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState("");

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        setActivityLoading(true);
        setActivityError("");

        const response = await api.get(`/tickets/${ticketId}/activities`);

        setActivities(response.data.activities);
      } catch (error) {
        setActivityError(
          error.response?.data?.message || "Failed to load activity history",
        );
      } finally {
        setActivityLoading(false);
      }
    };
    fetchActivities();
  }, [ticketId]);

  return (
    <div className="border-t pt-5">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">
        Activity History
      </h3>
      {activityLoading ? (
        <p className="text-sm text-gray-500">Loading activity history...</p>
      ) : activityError ? (
        <p className="text-sm text-red-600">{activityError}</p>
      ) : activities.length === 0 ? (
        <p className="text-sm text-gray-500">No activity recorded yet.</p>
      ) : (
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className="rounded-lg bg-gray-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-800">
                  {activity.actor_name}
                </p>

                <p className="text-sm text-gray-500">
                  {new Date(activity.created_at).toLocaleString()}
                </p>
              </div>

              <p className="text-sm text-gray-700">
                {activity.field_name
                  ? `Changed ${activity.field_name}`
                  : "Created this ticket"}
              </p>
              {activity.field_name && (
                <p className="mt-1 text-sm text-gray-600">
                  <span className="line-through">
                    {activity.old_value || "Empty"}
                  </span>
                  {"→"}
                  <span className="font-medium">
                    {activity.new_value || "Empty"}
                  </span>
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default TicketActivity;
