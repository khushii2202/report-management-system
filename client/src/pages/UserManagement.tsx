import { useEffect, useState, useCallback } from "react";
import {
  Table,
  Typography,
  Tag,
  Button,
  Select,
  message,
  Empty,
  Input,
} from "antd";
import { UserAddOutlined } from "@ant-design/icons";
import { InviteUserModal } from "../components/users/InviteUserModal";
import { ConfirmActionModal } from "../components/common/ConfirmActionModal";
import { makeRequest } from "../api/makeRequest";
import { User, UsersListResponse, Role } from "../types/user";
import { useAuthStore } from "../store/authStore";
import { CAN_MANAGE_USERS, CAN_CHANGE_ROLES } from "../constants/permissions";
import { useDebounce } from "../hooks/useDebounce";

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
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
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

  const fetchUsers = useCallback(
    async (currentPage: number, size: number) => {
      setLoading(true);
      try {
        const response = await makeRequest<{ data: UsersListResponse }>({
          method: "GET",
          url: "/users",
          params: {
            page: currentPage,
            limit: size,
            search: debouncedSearch,
            sortBy,
            sortOrder,
          },
        });
        setUsers(response.data.users);
        setTotal(response.data.total);
      } catch (error: any) {
        message.error(error.message || "Failed to load users");
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, sortBy, sortOrder],
  );

  useEffect(() => {
    fetchUsers(page, pageSize);
  }, [fetchUsers, page, pageSize, debouncedSearch, sortBy, sortOrder]);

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
      sorter: true,
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      sorter: true,
      render: (role: Role) => (
        <Tag color={ROLE_COLORS[role]}>{role.toUpperCase()}</Tag>
      ),
    },
    {
      title: "Joined",
      dataIndex: "createdAt",
      key: "createdAt",
      sorter: true,
      render: (dateString: string) => new Date(dateString).toLocaleDateString(),
    },
    ...(canChangeRoles
      ? [
          {
            title: "Actions",
            key: "actions",
            render: (_: any, record: User) => {
              // Hide control if this is the current user.
              if (record.id === currentUser?.id) {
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
        ]
      : []),
  ];

  const hasOnlyOwner = total === 1 && !debouncedSearch;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Title level={2} style={{ margin: 0 }}>
          User Management
        </Title>
        <div className="flex gap-4">
          <Input.Search
            placeholder="Search by email..."
            allowClear
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{ width: 250 }}
          />
          {canManageUsers && (
            <Button
              type="primary"
              icon={<UserAddOutlined />}
              onClick={() => setInviteModalOpen(true)}>
              Invite User
            </Button>
          )}
        </div>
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
          scroll={{ x: "max-content", y: "calc(100vh - 400px)" }}
          loading={loading}
          pagination={{
            current: page,
            pageSize,
            total,
          }}
          onChange={(pagination, filters, sorter: any) => {
            setPage(pagination.current || 1);
            setPageSize(pagination.pageSize || 10);
            if (sorter.order) {
              setSortBy(sorter.field as string);
              setSortOrder(sorter.order === "ascend" ? "asc" : "desc");
            } else {
              setSortBy("createdAt");
              setSortOrder("asc");
            }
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
