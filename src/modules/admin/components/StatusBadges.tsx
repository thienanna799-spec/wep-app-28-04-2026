import React from 'react';
import Badge from '../../../components/ui/Badge';
import { Role } from '../../../types/user.types';

export const UserRoleBadge: React.FC<{ role: Role }> = ({ role }) => {
  switch (role) {
    case 'super_admin': return <Badge variant="red" className="font-black uppercase tracking-tighter">Super Admin</Badge>;
    case 'admin': return <Badge variant="blue" className="font-bold">Admin</Badge>;
    case 'staff': return <Badge variant="purple" className="font-medium">Nhân viên</Badge>;
    case 'driver': return <Badge variant="amber" className="font-medium">Tài xế</Badge>;
    case 'pending': return <Badge variant="gray" className="italic">Chờ duyệt</Badge>;
    default: return <Badge variant="gray">{role}</Badge>;
  }
};

export const UserStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  switch (status) {
    case 'active': return <Badge variant="green" className="flex items-center gap-1.5"><div className="w-1 h-1 rounded-full bg-green-600 animate-pulse" /> Đang hoạt động</Badge>;
    case 'blocked': return <Badge variant="red">Bị khóa</Badge>;
    case 'pending': return <Badge variant="yellow">Chờ phê duyệt</Badge>;
    case 'inactive': return <Badge variant="gray">Ngừng hoạt động</Badge>;
    default: return <Badge variant="gray">{status}</Badge>;
  }
};
