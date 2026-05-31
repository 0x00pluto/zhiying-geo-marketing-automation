import { listMonitorTasks } from "@/actions/monitoring";
import { listClients } from "@/actions/clients";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/shared/page-header";
import { MonitoringCreateForm, MonitoringTaskLink } from "./monitoring-client";

const cycleLabels: Record<string, string> = {
  daily: "每日",
  weekly: "每周",
  monthly: "每月",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("zh-CN");
}

export default async function MonitoringPage() {
  const [tasks, clients] = await Promise.all([listMonitorTasks(), listClients()]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="跟踪 AI 搜索引擎中的品牌可见度与排名变化" />

      <Card>
        <CardHeader>
          <CardTitle>监测任务</CardTitle>
          <CardDescription>共 {tasks.length} 个活跃任务</CardDescription>
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              暂无监测任务，请创建第一个任务
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>客户</TableHead>
                  <TableHead>问题</TableHead>
                  <TableHead>平台</TableHead>
                  <TableHead>周期</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell>{task.clientName}</TableCell>
                    <TableCell className="max-w-xs truncate">{task.question}</TableCell>
                    <TableCell>{task.platform}</TableCell>
                    <TableCell>{cycleLabels[task.cycle] ?? task.cycle}</TableCell>
                    <TableCell>
                      <Badge variant={task.status === "active" ? "default" : "secondary"}>
                        {task.status === "active" ? "进行中" : task.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(task.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <MonitoringTaskLink id={task.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="max-w-md">
        <MonitoringCreateForm clients={clients.map((c) => ({ id: c.id, name: c.name }))} />
      </div>
    </div>
  );
}
