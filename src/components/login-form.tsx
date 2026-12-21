"use client"
import { cn } from "cn"
import {FaGoogle} from "react-icons/fa"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import {useRouter} from "next/navigation"
import { signInWithPopup } from "firebase/auth"
import { auth, googleProvider } from "@/lib/firebase"
import axios from "axios"
import { useDispatch } from "react-redux"
import { setUserData } from "@/redux/userSlice"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter();
  const dispatch = useDispatch();
  async function handleSubmit(){
    try {
      const data = await signInWithPopup(auth,googleProvider);
      const token = await data.user.getIdToken();
      const response = await axios.post(
        "/api/auth/login",{
          token
        }
      );

      if(response.status === 200){
        dispatch(setUserData(response.data.user))
        router.replace("/home")
      }
    } catch (error) {
      console.log(error);
    }
  }
  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="border-0 bg-transparent shadow-none">
        <CardHeader className="space-y-3 text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight text-white">Welcome to Automus.AI</CardTitle>
          <CardDescription className="text-sm text-zinc-400"> 
            Sign in and build your AI ecosystem
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form>
            <FieldGroup>
              <Field>
                <Button 
                onClick={handleSubmit}
                variant="outline" type="button" className={"h-12 w-full gap-3 rounded-xl border-white/15 bg-white/[0.04] text-sm font-medium text-white transition hover:border-violet-400/50 hover:bg-white/[0.08] hover:text-white"}>
                  <FaGoogle/>
                  Login with Google
                </Button>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
