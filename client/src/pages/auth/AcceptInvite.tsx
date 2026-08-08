import { useState, useEffect } from "react";
import { Form, Input, Button, Alert } from "antd";
import { LockOutlined } from "@ant-design/icons";
import { useNavigate, useSearchParams, Link, Navigate } from "react-router-dom";
import { ApiError } from "../../api/makeRequest";
import { useAuthStore } from "../../store/authStore";
import { useLoadingStore } from "../../store/loadingStore";

export const AcceptInvite = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const navigate = useNavigate();
  const acceptInvite = useAuthStore((state) => state.acceptInvite);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const loading = useLoadingStore((state) => state.isLoading);

  // If a user clicks an invite link while already logged in as someone else,
  // we must log them out so they can accept the invite cleanly.
  useEffect(() => {
    if (isAuthenticated) {
      clearAuth();
    }
  }, [isAuthenticated, clearAuth]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const onFinish = (values: any) => {
    setErrorMsg(null);
    acceptInvite({
      data: { token, password: values.password },
      successCallback: () => {
        navigate("/dashboard");
      },
      errorCallback: (err: any) => {
        const apiError = err as ApiError;
        const msg = apiError.message?.toLowerCase() || "";

        let displayError = "Something went wrong, please try again.";
        if (msg.includes("already been accepted")) {
          displayError = "This invite has already been used.";
        } else if (msg.includes("expired") || msg.includes("invalid")) {
          displayError =
            "This invite link has expired or is invalid. Please ask your admin to send a new one.";
        } else if (apiError.message) {
          displayError = apiError.message;
        }

        setErrorMsg(displayError);
      },
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-xl shadow-lg">
        <div>
          <h2 className="text-center text-3xl font-bold tracking-tight text-gray-900">
            Accept Invitation
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Please set a password to create your account.
          </p>
        </div>

        {errorMsg && (
          <div className="space-y-3 mb-4">
            <Alert message={errorMsg} type="error" showIcon />
            {errorMsg.includes("already been used") && (
              <div className="text-center">
                <Link
                  to="/login"
                  className="font-medium text-blue-600 hover:underline">
                  Go to Login
                </Link>
              </div>
            )}
          </div>
        )}

        <Form
          name="accept_invite"
          onFinish={onFinish}
          size="large"
          layout="vertical">
          <Form.Item
            name="password"
            rules={[{ required: true, message: "Please enter your password" }]}>
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Password"
              disabled={loading}
            />
          </Form.Item>

          <Form.Item
            name="confirm"
            dependencies={["password"]}
            rules={[
              { required: true, message: "Please confirm your password" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("password") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(
                    new Error("The two passwords do not match"),
                  );
                },
              }),
            ]}>
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Confirm Password"
              disabled={loading}
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              className="w-full"
              loading={loading}>
              Create Account
            </Button>
          </Form.Item>
        </Form>
      </div>
    </div>
  );
};
