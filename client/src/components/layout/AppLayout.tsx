import { Layout, Tag, Select, message } from "antd";
import { Outlet, useNavigate } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { useAuthStore } from "../../store/authStore";

const { Header, Content } = Layout;

export const AppLayout = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const tenant = useAuthStore((state) => state.tenant);
  const accessibleTenants = useAuthStore((state) => state.accessibleTenants);
  const switchTenantAction = useAuthStore((state) => state.switchTenant);

  const ROLE_COLORS: Record<string, string> = {
    owner: "gold",
    admin: "blue",
    editor: "green",
    viewer: "default",
  };

  const handleTenantSwitch = async (tenantId: string) => {
    if (tenant?.tenantId === tenantId) return;

    try {
      await switchTenantAction({
        data: { tenantId },
        successCallback: () => {
          const newTenantName = accessibleTenants.find(t => t.tenantId === tenantId)?.tenantName;
          message.success(`Switched to ${newTenantName}`);
          navigate("/dashboard");
        },
        errorCallback: (error: any) => {
          message.error(error.message || "Failed to switch tenant");
        }
      });
    } catch (e) {
      // handled by errorCallback
    }
  };

  return (
    <Layout className="min-h-screen">
      <Sidebar />
      <Layout>
        <Header className="bg-white px-6 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold m-0">
              Report Management System
            </h1>
            
            {tenant && (
              <div className="flex items-center ml-4 border-l pl-4 border-gray-200">
                <span className="text-gray-500 text-sm mr-2">Tenant:</span>
                {accessibleTenants && accessibleTenants.length > 1 ? (
                  <Select
                    value={tenant.tenantId}
                    onChange={handleTenantSwitch}
                    style={{ width: 200 }}
                    options={accessibleTenants.map(t => ({
                      value: t.tenantId,
                      label: t.tenantName,
                    }))}
                  />
                ) : (
                  <span className="font-medium text-gray-700">{tenant.tenantName}</span>
                )}
              </div>
            )}
          </div>
          
          {user && (
            <div className="flex items-center gap-2">
              <span className="text-gray-600 text-sm">{user.email}</span>
              <Tag color={user.role ? (ROLE_COLORS[user.role] || "default") : "default"} className="m-0">
                {user.role ? user.role.toUpperCase() : 'UNKNOWN'}
              </Tag>
            </div>
          )}
        </Header>
        <Content className="m-6 p-6 bg-white rounded-lg shadow-sm">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};
