import { useEffect, useState, useRef } from "react";
import * as signalR from "@microsoft/signalr";
import { toast } from "sonner";
import { NotificationData } from "@/types";

type NotificationCallback = (data: NotificationData) => void;

export const useSignalR = (
  userId: string | null,
  onNotification?: NotificationCallback
) => {
  const [connection, setConnection] = useState<signalR.HubConnection | null>(
    null
  );

  const callbackRef = useRef(onNotification);
  useEffect(() => {
    callbackRef.current = onNotification;
  }, [onNotification]);

  useEffect(() => {
    if (!userId) return;

    let isMounted = true;
    let newConnection: signalR.HubConnection | null = null;

    const connect = async () => {
      newConnection = new signalR.HubConnectionBuilder()
        .withUrl("http://localhost:5000/hub/notifications", {
          withCredentials: true,
          skipNegotiation: true,
          transport: signalR.HttpTransportType.WebSockets
        })
        .withAutomaticReconnect()
        .build();

      newConnection.on("ReceiveNotification", (data: any) => {
        if (isMounted) {
          const parsedData: NotificationData =
            typeof data === "string" ? JSON.parse(data) : data;

          if (callbackRef.current) {
            callbackRef.current(parsedData);
          } else {
            toast.info("Уведомление", { description: parsedData.message });
          }
        }
      });

      try {
        await newConnection.start();
        console.log("SignalR Connected");
        await newConnection.invoke("JoinGroup", userId);

        if (isMounted) {
          setConnection(newConnection);
        }
      } catch (err) {
        console.error("SignalR Connection Error: ", err);
      }
    };

    connect();

    return () => {
      isMounted = false;
      newConnection?.stop();
    };
  }, [userId]);

  return connection;
};
