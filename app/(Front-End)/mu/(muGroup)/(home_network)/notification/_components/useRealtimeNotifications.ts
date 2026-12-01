import baseApiSlice from "@/feature/slice/baseApi";
import { subscribeUserChannel } from "@/lib/userChannel";
import { useEffect } from "react";
import { useDispatch } from "react-redux";

export const useRealtimeNotifications = (
  userId: string | number | undefined,
) => {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!userId) return;

    return subscribeUserChannel(userId, {
      onNotification: () => {
        dispatch(baseApiSlice.util.invalidateTags(["Notifications"]));
      },
    });
  }, [userId, dispatch]);
};
