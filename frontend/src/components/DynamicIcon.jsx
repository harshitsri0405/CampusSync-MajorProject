import {
  ShieldCheck,
  Users,
  GraduationCap,
  Building2,
  User,
  Hash,
  Landmark,
  MapPin,
  Map,
  Globe,
  Mail,
  Phone,
    HeartHandshake,
} from 'lucide-react'

const REGISTRY = {
  ShieldCheck,
  Users,
  GraduationCap,
  Building2,
  User,
  Hash,
  Landmark,
  MapPin,
  Map,
  Globe,
  Mail,
  Phone,
    HeartHandshake,
}

export default function DynamicIcon({ name, ...props }) {
  const Cmp = REGISTRY[name] || User
  return <Cmp {...props} />
}
