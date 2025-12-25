"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { api, ordersApi, paymentsApi } from "@/lib/api";
import { useSignalR } from "@/hooks/useSignalR";
import { Order, NotificationData, OrderStatus } from "@/types";

export default function Home() {
  const [userId, setUserId] = useState<string>("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [amount, setAmount] = useState("");
  const [depositAmount, setDepositAmount] = useState("");

  const refreshOrders = async () => {
    if (!userId) return;
    try {
      const res = await ordersApi.list(userId);

      setOrders((prevOrders) => {
        const serverOrders = res.data;
        return serverOrders.map((serverOrder: Order) => {
          const localOrder = prevOrders.find((o) => o.id === serverOrder.id);
          if (
            localOrder &&
            localOrder.status !== OrderStatus.New &&
            serverOrder.status === OrderStatus.New
          ) {
            return { ...serverOrder, status: localOrder.status };
          }
          return serverOrder;
        });
      });
    } catch (e) {
      console.error("Ошибка обновления списка заказов", e);
    }
  };

  useSignalR(isLoggedIn ? userId : null, (data: NotificationData) => {
    console.log("Получен Fat Event:", data);

    const orderExists = orders.some((o) => o.id === data.orderId);
    if (!orderExists) {
      refreshOrders().then(() => {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === data.orderId ? { ...o, status: data.status } : o
          )
        );
      });
    }

    if (data.status === OrderStatus.Finished) {
      toast.success(data.message);
    } else {
      toast.error(data.message);
    }

    setOrders((prevOrders) =>
      prevOrders.map((order) => {
        if (order.id === data.orderId) {
          return { ...order, status: data.status };
        }
        return order;
      })
    );

    paymentsApi.getBalance(userId).then((res) => setBalance(res.data.balance));
  });

  useEffect(() => {
    if (isLoggedIn && userId) {
      const loadInitialData = async () => {
        try {
          const [balanceRes, ordersRes] = await Promise.all([
            paymentsApi.getBalance(userId),
            ordersApi.list(userId),
          ]);
          setBalance(balanceRes.data.balance);
          setOrders(ordersRes.data);
        } catch (e) {
          console.error(e);
        }
      };
      loadInitialData();
    }
  }, [isLoggedIn, userId]);

  const handleLogin = async () => {
    if (!userId) {
      toast.error("Введите ID пользователя");
      return;
    }

    const guidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!guidRegex.test(userId)) {
      toast.error("Неверный формат ID пользователя (ожидается GUID)");
      return;
    }

    try {
      await paymentsApi.getBalance(userId);
      toast.success("Вход выполнен");
      setIsLoggedIn(true);
    } catch (e: any) {
      if (e.response?.status === 404) {
        try {
          await paymentsApi.createAccount(userId);
          toast.success("Аккаунт создан!");
          setIsLoggedIn(true);
        } catch (createError: any) {
          if (
            createError.response &&
            createError.response.data &&
            createError.response.data.errors
          ) {
            const errors = createError.response.data.errors;
            const errorMessages = Object.values(errors).flat().join(", ");
            toast.error(errorMessages);
          } else if (
            createError.response &&
            typeof createError.response.data === "string"
          ) {
            toast.error(createError.response.data);
          } else {
            toast.error("Не удалось создать аккаунт");
          }
        }
      } else {
        toast.error("Ошибка соединения");
      }
    }
  };

  const handleDeposit = async () => {
    if (!depositAmount) return;
    try {
      await paymentsApi.deposit(userId, parseFloat(depositAmount));
      toast.success(`Баланс пополнен на ${depositAmount} ₽`);
      setDepositAmount("");

      const res = await paymentsApi.getBalance(userId);
      setBalance(res.data.balance);
    } catch (e: any) {
      if (e.response && e.response.data && e.response.data.errors) {
        const errors = e.response.data.errors;
        const errorMessages = Object.values(errors).flat().join(", ");
        toast.error(errorMessages);
      } else if (e.response && typeof e.response.data === "string") {
        toast.error(e.response.data);
      } else {
        toast.error("Ошибка пополнения");
      }
    }
  };

  const handleCreateOrder = async () => {
    if (!amount) return;
    try {
      const res = await ordersApi.create(userId, parseFloat(amount));

      setOrders((prev) => [res.data, ...prev]);

      toast.info("Заказ создан. Ожидайте обработки...");
      setAmount("");

      await refreshOrders();
    } catch (e: any) {
      if (e.response && e.response.data && e.response.data.errors) {
        const errors = e.response.data.errors;
        const errorMessages = Object.values(errors).flat().join(", ");
        toast.error(errorMessages);
      } else if (e.response && typeof e.response.data === "string") {
        toast.error(e.response.data);
      } else {
        toast.error("Не удалось создать заказ");
      }
    }
  };

  const getStatusColor = (status: number) => {
    switch (status) {
      case OrderStatus.Finished: // 2
        return "bg-green-100 text-green-800 border-green-200";
      case OrderStatus.New: // 1
        return "bg-blue-100 text-blue-800 border-blue-200";
      case OrderStatus.Cancelled: // 3
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusLabel = (status: number) => {
    switch (status) {
      case OrderStatus.New:
        return "New";
      case OrderStatus.Finished:
        return "Finished";
      case OrderStatus.Cancelled:
        return "Canceled";
      default:
        return "Error";
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50/50 p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">
              Интернет-магазин Гоzон
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="User UUID"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            />
            <Button className="w-full" onClick={handleLogin}>
              Войти
            </Button>
            <Button
              variant="ghost"
              className="w-full text-xs text-muted-foreground"
              onClick={() => setUserId(crypto.randomUUID())}
            >
              Сгенерировать случайный ID
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-4 md:space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-xl shadow-sm border gap-4">
          <div className="w-full md:w-auto overflow-hidden">
            <h1 className="text-2xl font-bold tracking-tight">
              Личный кабинет
            </h1>
            <p className="text-sm text-muted-foreground font-mono mt-1 truncate">
              {userId}
            </p>
          </div>
          <div className="flex w-full md:w-auto items-center justify-between md:justify-end gap-6">
            <div className="text-right">
              <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Ваш баланс
              </div>
              <div className="text-2xl font-bold tabular-nums text-primary">
                {balance ?? "..."} ₽
              </div>
            </div>
            <div className="flex gap-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button size="lg">Пополнить</Button>
                </DialogTrigger>
                <DialogContent className="max-w-[90vw] md:max-w-lg rounded-lg">
                  <DialogHeader>
                    <DialogTitle>Пополнение счета</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <Input
                      type="number"
                      placeholder="Введите сумму"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                    />
                    <Button className="w-full" onClick={handleDeposit}>
                      Оплатить
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setIsLoggedIn(false)}
                className="md:hidden"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 15 15"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M13.5 7.5L10.5 10.75M13.5 7.5L10.5 4.25M13.5 7.5L4 7.5M8 13.5H1.5L1.5 1.5H8"
                    stroke="currentColor"
                    strokeLinecap="square"
                  />
                </svg>
              </Button>
              <Button
                variant="outline"
                onClick={() => setIsLoggedIn(false)}
                className="hidden md:inline-flex"
              >
                Выход
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-8">
          <Card className="shadow-sm border-none lg:col-span-1 h-fit">
            <CardHeader>
              <CardTitle>Быстрый заказ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                type="number"
                placeholder="Сумма заказа"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <Button
                className="w-full"
                onClick={handleCreateOrder}
                disabled={!amount}
              >
                Оформить заказ
              </Button>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none lg:col-span-2">
            <CardHeader>
              <CardTitle>История операций</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px] pl-4">ID</TableHead>
                    <TableHead>Сумма</TableHead>
                    <TableHead className="text-right pr-4">Статус</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground pl-4">
                        {order.id.slice(0, 8)}...
                      </TableCell>
                      <TableCell className="font-medium">
                        {order.amount.toLocaleString()} ₽
                      </TableCell>
                      <TableCell className="text-right pr-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(
                            order.status
                          )} transition-colors duration-500 whitespace-nowrap`}
                        >
                          {getStatusLabel(order.status)}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                  {orders.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="h-24 text-center text-muted-foreground"
                      >
                        История заказов пуста
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
