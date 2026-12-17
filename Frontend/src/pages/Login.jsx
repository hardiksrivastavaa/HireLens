import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import { ArrowRight, Loader2, Lock, Mail } from 'lucide-react';
import AuthLayout from '../components/AuthLayout.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/axios.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const schema = yup.object({
  email: yup.string().trim().email('Enter a valid email').required('Email is required'),
  password: yup.string().required('Password is required'),
});

export default function Login() {
  useDocumentTitle('Log in');
  const { login } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(schema) });

  async function onSubmit(data) {
    try {
      await login(data);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not log in'));
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue screening candidates."
      footer={
        <>
          New to HireLens?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">Create an account</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormField id="email" label="Work email" type="email" icon={Mail} autoComplete="email" placeholder="you@company.com" error={errors.email?.message} {...register('email')} />
        <FormField id="password" label="Password" type="password" icon={Lock} autoComplete="current-password" placeholder="••••••••" error={errors.password?.message} {...register('password')} />
        <button type="submit" className="btn btn-primary w-full py-2.5" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
          Log in
          {!isSubmitting && <ArrowRight className="size-4" />}
        </button>
      </form>
    </AuthLayout>
  );
}
