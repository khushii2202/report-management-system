import { useAuthStore } from "../store/authStore";
import { Card, Typography } from "antd";

const { Title, Text } = Typography;

export const Dashboard = () => {
  const user = useAuthStore((state) => state.user);
  const tenant = useAuthStore((state) => state.tenant);
  return (
    <div className="space-y-6">
      <Title level={2}>Dashboard</Title>

      {user && (
        <Card title="Welcome" className="max-w-2xl">
          <div className="flex flex-col space-y-2 text-lg">
            <div>
              <Text strong>User Email: </Text>
              <Text>{user.email}</Text>
            </div>
            <div>
              <Title level={4} style={{ margin: 0 }}>
                {tenant?.tenantName} ({tenant?.tenantId})
              </Title>
            </div>
            <div>
              <Text strong>Role: </Text>
              <Text>{user.role}</Text>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
