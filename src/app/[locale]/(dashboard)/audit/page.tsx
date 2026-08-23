import { getAuditLogs } from "@/app/actions/shift";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { getTranslations } from "next-intl/server";

export default async function AuditPage() {
  const logs = await getAuditLogs();
  const t = await getTranslations("audit");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">{t("title")}</h2>
        <p className="text-muted-foreground mt-1">
          {t("description")}
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("table_time")}</TableHead>
              <TableHead>{t("table_user")}</TableHead>
              <TableHead>{t("table_action")}</TableHead>
              <TableHead>{t("table_details")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                  {t("no_logs")}
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {format(new Date(log.createdAt), "dd MMM yyyy HH:mm:ss")}
                  </TableCell>
                  <TableCell>{log.user?.name || log.user?.email || "System"}</TableCell>
                  <TableCell className="font-medium text-xs">{log.action}</TableCell>
                  <TableCell className="text-xs">{log.details}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
