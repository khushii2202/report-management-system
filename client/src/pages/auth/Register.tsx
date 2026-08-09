import { useState } from "react";
import { Form, Input, Button, Alert, message } from "antd";
import { UserOutlined, LockOutlined, BankOutlined } from "@ant-design/icons";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { ApiError } from "../../api/makeRequest";
import { useAuthStore } from "../../store/authStore";
import { useLoadingStore } from "../../store/loadingStore";

export const Register = () => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const navigate = useNavigate();
  const register = useAuthStore((state) => state.register);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const loading = useLoadingStore((state) => state.isLoading);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onFinish = (values: any) => {
    setErrorMsg(null);
    register({
      data: {
        tenantName: values.tenantName,
        email: values.email,
        password: values.password,
      },
      successCallback: () => {
        message.success("Registered successfully");
        navigate("/dashboard");
      },
      errorCallback: (err: any) => {
        const apiError = err as ApiError;
        const msg =
          apiError.message || "Registration failed. Please try again.";
        setErrorMsg(msg);
        message.error(msg);
      },
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-xl shadow-lg">
        <div>
          <h2 className="text-center text-3xl font-bold tracking-tight text-gray-900">
            Register new tenant
          </h2>
        </div>

        {errorMsg && (
          <Alert message={errorMsg} type="error" showIcon className="mb-4" />
        )}

        <Form
          name="register"
          onFinish={onFinish}
          size="large"
          layout="vertical">
          <Form.Item
            name="tenantName"
            rules={[
              {
                required: true,
                message: "Please input your Organization Name!",
              },
            ]}>
            <Input
              prefix={<BankOutlined />}
              placeholder="Organization / Tenant Name"
            />
          </Form.Item>

          <Form.Item
            name="email"
            rules={[
              { required: true, message: "Please input your Email!" },
              { type: "email", message: "Please enter a valid email!" },
            ]}>
            <Input prefix={<UserOutlined />} placeholder="Email" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[
              { required: true, message: "Please input your Password!" },
              { min: 8, message: "Password must be at least 8 characters" },
            ]}
            hasFeedback>
            <Input.Password prefix={<LockOutlined />} placeholder="Password" />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            dependencies={["password"]}
            hasFeedback
            rules={[
              { required: true, message: "Please confirm your password!" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("password") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(
                    new Error(
                      "The new password that you entered do not match!",
                    ),
                  );
                },
              }),
            ]}>
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Confirm Password"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              className="w-full"
              loading={loading}>
              Register
            </Button>
          </Form.Item>

          <div className="text-center mt-4">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </Form>
      </div>
    </div>
  );
};
