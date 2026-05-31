/**
 * Demo 环境邀请邮件：写入日志并返回成功。
 * 生产环境可替换为 SMTP / 第三方邮件服务。
 */
export async function sendInviteEmail(input: {
  to: string;
  tenantName: string;
  inviteUrl: string;
  rolesLabel: string;
}) {
  console.info(
    `[invite-email] to=${input.to} tenant=${input.tenantName} roles=${input.rolesLabel} url=${input.inviteUrl}`
  );
  return { sent: true as const };
}
