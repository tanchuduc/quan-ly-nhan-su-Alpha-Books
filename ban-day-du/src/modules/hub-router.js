import { handleDirectoryApi } from './directory.js';
import { handleFeedApi } from './feed.js';
import { handleMilestonesApi } from './milestones.js';
import { handleSurveyApi } from './survey.js';
import { handleKudosApi } from './kudos.js';
import { handleRewardsApi } from './rewards.js';
import { handleEventsApi } from './events.js';

const handlers = [handleDirectoryApi, handleFeedApi, handleMilestonesApi, handleSurveyApi, handleKudosApi, handleRewardsApi, handleEventsApi];

export async function requireHubAdmin(ctx, options = {}) {
  const { db, req, p, json, qtUser, qtScope, qtLog } = ctx;
  const user = options.user !== undefined ? options.user : await qtUser(db, req);
  if (!user) {
    const msg = 'Chưa đăng nhập.';
    return { ok: false, response: json({ ok: false, loi: msg, error: msg }, 401) };
  }
  const write = options.write !== undefined
    ? Boolean(options.write)
    : req.method !== 'GET' && req.method !== 'HEAD';
  const deny = async (msg, logReason) => {
    if (!options.silent && typeof qtLog === 'function') await qtLog(db, user, 'từ chối hub', p || '', logReason);
    return { ok: false, response: json({ ok: false, loi: msg, error: msg }, 403) };
  };
  if (typeof qtScope !== 'function') {
    return deny('Không xác minh được phạm vi phân quyền.', 'thiếu qtScope');
  }
  const scope = await qtScope(db, user);
  if (!scope || scope.none) {
    return deny('Tài khoản chưa được gán vai trò.', 'chưa có vai trò');
  }
  if (!scope.sys) {
    const hasPb = Array.isArray(scope.pb) ? scope.pb.length > 0 : Boolean(scope.pb);
    if (hasPb) {
      return deny('Tài khoản giới hạn phòng ban không có quyền thực hiện thao tác quản trị Hub.', 'giới hạn phòng ban');
    }
    if (write && !scope.w) {
      return deny('Tài khoản chỉ có quyền xem – không được phép thay đổi dữ liệu Hub.', 'thiếu quyền ghi');
    }
  }
  return { ok: true, user, scope };
}

export async function handleHubApi(ctx) {
  if (!ctx.p.startsWith('/api/hub/') && !ctx.p.startsWith('/api/qt/hub/')) return null;
  for (const handle of handlers) {
    const response = await handle(ctx);
    if (response !== null) return response;
  }
  return null;
}
