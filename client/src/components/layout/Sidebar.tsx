import { Layout, Menu, Button } from "antd";
import {
  DashboardOutlined,
  FolderOutlined,
  TeamOutlined,
  SettingOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";

const { Sider } = Layout;

export const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const menuItems = [
    {
      key: "/dashboard",
      icon: <DashboardOutlined />,
      label: "Dashboard",
    },
    {
      key: "/files",
      icon: <FolderOutlined />,
      label: "File Manager",
    },
    {
      key: "/users",
      icon: <TeamOutlined />,
      label: "User Management",
    },
    {
      key: "/settings",
      icon: <SettingOutlined />,
      label: "Settings",
    },
  ];

  const handleLogout = () => {
    clearAuth();
    navigate("/login");
  };

  return (
    <Sider theme="dark" breakpoint="lg" collapsedWidth="0">
      <div className="flex h-full flex-col">
        <div className="flex h-16 shrink-0 items-center justify-center text-white font-bold text-xl tracking-wider">
          RMS
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          onClick={({ key }) => navigate(key)}
          items={menuItems}
          className="flex-1 overflow-y-auto"
        />

        <div className="shrink-0 p-3">
          <Button
            color="danger"
            type="text"
            variant="filled"
            icon={<LogoutOutlined />}
            onClick={handleLogout}
            className="w-full">
            Logout
          </Button>
        </div>
      </div>
    </Sider>
  );
};
