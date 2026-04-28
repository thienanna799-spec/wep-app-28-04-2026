import React from 'react';
import { Shield, Lock, Database } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';

interface AdminSecurityTabProps {
  pendingCount: number;
  onViewPending: () => void;
}

const AdminSecurityTab: React.FC<AdminSecurityTabProps> = ({ pendingCount, onViewPending }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="p-6 space-y-4 border-t-4 border-indigo-500">
        <div className="p-3 bg-indigo-50 w-12 h-12 rounded-2xl flex items-center justify-center">
          <Shield className="w-6 h-6 text-indigo-600" />
        </div>
        <h3 className="font-bold text-slate-900">Whitelist Domain</h3>
        <p className="text-sm text-slate-500">Chỉ cho phép đăng nhập từ các domain công ty được chỉ định.</p>
        <div className="space-y-2">
          <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-xs">
            <span className="font-mono">@company.com</span>
            <Badge variant="indigo">Yêu cầu</Badge>
          </div>
          <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-xs">
            <span className="font-mono">@gepoder.click</span>
            <Badge variant="indigo">Yêu cầu</Badge>
          </div>
          <Button variant="secondary" size="sm" className="w-full text-[10px] font-bold">Thêm domain mới</Button>
        </div>
      </Card>

      <Card className="p-6 space-y-4 border-t-4 border-rose-500">
        <div className="p-3 bg-rose-50 w-12 h-12 rounded-2xl flex items-center justify-center">
          <Lock className="w-6 h-6 text-rose-600" />
        </div>
        <h3 className="font-bold text-slate-900">Số tài khoản chờ duyệt</h3>
        <p className="text-sm text-slate-500">Các thành viên mới đăng ký qua Gmail cần được phê duyệt trước khi truy cập.</p>
        <div className="flex justify-between items-end">
          <span className="text-4xl font-black text-rose-600">{pendingCount}</span>
          <Button size="sm" onClick={onViewPending} className="bg-rose-600 shadow-sm">Xem ngay</Button>
        </div>
      </Card>

      <Card className="p-6 space-y-4 border-t-4 border-amber-500">
        <div className="p-3 bg-amber-50 w-12 h-12 rounded-2xl flex items-center justify-center">
          <Database className="w-6 h-6 text-amber-600" />
        </div>
        <h3 className="font-bold text-slate-900">Backup & Khôi phục</h3>
        <p className="text-sm text-slate-500">Tự động sao lưu toàn bộ cơ sở dữ liệu users và log hàng ngày.</p>
        <div className="pt-4 flex gap-2">
          <Button variant="secondary" className="flex-1 text-xs">Tải toàn bộ DB</Button>
          <Button className="bg-amber-600 flex-1 text-xs shadow-sm">Setup Auto-backup</Button>
        </div>
      </Card>
    </div>
  );
};

export default AdminSecurityTab;
