import { useEffect, useState, useCallback } from "react";
import { Table, Typography, Tag, Button, Select, message, Empty } from "antd";
import { UserAddOutlined } from "@ant-design/icons";
import { InviteUserModal } from "../components/users/InviteUserModal";
import { ConfirmActionModal } from "../components/common/ConfirmActionModal";
import { makeRequest } from "../api/makeRequest";
import { User, UsersListResponse, Role } from "../types/user";
import { useAuthStore } from "../store/authStore";
import { CAN_MANAGE_USERS, CAN_CHANGE_ROLES } from "../constants/permissions";

const { Title } = Typography;

const ROLE_COLORS: Record<Role, string> = {
  owner: "gold",
  admin: "blue",
  editor: "green",
  viewer: "default",
};

export const UserManagement = () => {
  const currentUser = useAuthStore((state) => state.user);

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [roleChangeTarget, setRoleChangeTarget] = useState<{
    userId: string;
    newRole: Role;
    currentRole: Role;
  } | null>(null);
  const [roleUpdating, setRoleUpdating] = useState(false);

  const canManageUsers = currentUser
    ? CAN_MANAGE_USERS.includes(currentUser.role as Role)
    : false;
  const canChangeRoles = currentUser
    ? CAN_CHANGE_ROLES.includes(currentUser.role as Role)
    : false;

  const fetchUsers = useCallback(async (currentPage: number, size: number) => {
    setLoading(true);
    try {
      const response = await makeRequest<{ data: UsersListResponse }>({
        method: "GET",
        url: "/users",
        params: { page: currentPage, limit: size },
      });
      setUsers(response.data.users);
      setTotal(response.data.total);
    } catch (error: any) {
      message.error(error.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers(page, pageSize);
  }, [fetchUsers, page, pageSize]);

  const confirmRoleChange = async () => {
    if (!roleChangeTarget) return;

    setRoleUpdating(true);
    try {
      if (roleChangeTarget.newRole === "owner") {
        await makeRequest({
          method: "POST",
          url: `/users/${roleChangeTarget.userId}/transfer-ownership`,
        });

        // Refresh token to update the current user's role to admin
        await new Promise<void>((resolve) => {
          useAuthStore.getState().refresh({
            successCallback: () => {
              message.success("Ownership transferred. You are now an Admin.");
              resolve();
            },
            errorCallback: () => resolve(), // Fallback
          });
        });
      } else {
        await makeRequest({
          method: "PATCH",
          url: `/users/${roleChangeTarget.userId}/role`,
          data: { role: roleChangeTarget.newRole },
        });
        message.success("Role updated successfully");
      }

      fetchUsers(page, pageSize);
      setRoleChangeTarget(null);
    } catch (error: any) {
      message.error(error.message || "Failed to update role");
    } finally {
      setRoleUpdating(false);
    }
  };

  const columns = [
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (role: Role) => (
        <Tag color={ROLE_COLORS[role]}>{role.toUpperCase()}</Tag>
      ),
    },
    {
      title: "Joined",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (dateString: string) => new Date(dateString).toLocaleDateString(),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_: any, record: User) => {
        // Hide control completely if not allowed, or if this is the current user.
        if (!canChangeRoles || record.id === currentUser?.id) {
          return null;
        }

        return (
          <Select
            value={record.role}
            onChange={(value) => {
              if (value !== record.role) {
                setRoleChangeTarget({
                  userId: record.id,
                  newRole: value,
                  currentRole: record.role,
                });
              }
            }}
            style={{ width: 120 }}
            options={[
              { value: "owner", label: "Owner" },
              { value: "admin", label: "Admin" },
              { value: "editor", label: "Editor" },
              { value: "viewer", label: "Viewer" },
            ]}
          />
        );
      },
    },
  ];

  const hasOnlyOwner = total === 1;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Title level={2} style={{ margin: 0 }}>
          User Management
        </Title>
        {canManageUsers && (
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            onClick={() => setInviteModalOpen(true)}>
            Invite User
          </Button>
        )}
      </div>

      {!loading && hasOnlyOwner ? (
        <Empty
          description="You are the only user in this tenant."
          className="my-10"
        />
      ) : (
        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page,
            pageSize,
            total,
            onChange: (p, s) => {
              setPage(p);
              setPageSize(s);
            },
          }}
        />
      )}

      <InviteUserModal
        open={inviteModalOpen}
        onCancel={() => setInviteModalOpen(false)}
        onSuccess={() => {
          setInviteModalOpen(false);
          fetchUsers(page, pageSize);
        }}
      />

      <ConfirmActionModal
        open={!!roleChangeTarget}
        title={
          roleChangeTarget?.newRole === "owner"
            ? "Transfer Ownership?"
            : "Change User Role?"
        }
        content={
          roleChangeTarget?.newRole === "owner"
            ? "Are you sure you want to transfer ownership to this user? You will be demoted to Admin."
            : `Are you sure you want to change this user's role from ${roleChangeTarget?.currentRole} to ${roleChangeTarget?.newRole}?`
        }
        confirmText={
          roleChangeTarget?.newRole === "owner"
            ? "Yes, Transfer"
            : "Yes, Change Role"
        }
        danger={roleChangeTarget?.newRole === "owner"}
        loading={roleUpdating}
        onConfirm={confirmRoleChange}
        onCancel={() => setRoleChangeTarget(null)}
      />
    </div>
  );
};
