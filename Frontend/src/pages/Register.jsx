import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import { ArrowRight, Loader2, Lock, Mail, UserRound } from 'lucide-react';
import AuthLayout from '../components/AuthLayout.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/axios.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const schema = yup.object({
  name: yup.string().trim().min(2, 'Name must be at least 2 characters').required('Name is required'),
  email: yup.string().trim().email('Enter a valid email').required('Email is required'),
  password: yup.string().min(8, 'Password must be at least 8 characters').required('Password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords do not match')
    .required('Please confirm your password'),
});

export default function Register() {
  useDocumentTitle('Create account');
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(schema) });

  async function onSubmit({ name, email, password }) {
    try {
      await registerAccount({ name, email, password });
      toast.success('Account created');
      navigate('/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not create account'));
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start screening resumes against job descriptions in minutes."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">Log in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField id="name" label="Full name" icon={UserRound} autoComplete="name" placeholder="Priya Sharma" error={errors.name?.message} {...register('name')} />
        <FormField id="email" label="Work email" type="email" icon={Mail} autoComplete="email" placeholder="you@company.com" error={errors.email?.message} {...register('email')} />
        <FormField id="password" label="Password" type="password" icon={Lock} autoComplete="new-password" placeholder="At least 8 characters" hint="Use 8 or more characters." error={errors.password?.message} {...register('password')} />
        <FormField id="confirmPassword" label="Confirm password" type="password" icon={Lock} autoComplete="new-password" placeholder="Repeat your password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <button type="submit" className="btn btn-primary mt-2 w-full py-2.5" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
          Create account
          {!isSubmitting && <ArrowRight className="size-4" />}
        </button>
      </form>
    </AuthLayout>
  );
}
