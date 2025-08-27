"use client";

import React, { FC } from "react";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  LineChart,
  Users,
  DollarSign,
  BarChart3,
  Dumbbell,
  HeartPulse,
  CalendarDays,
  Target,
  ClipboardList,
  CalendarPlus,
  ArrowUp,
  Clock,
  Bike,
} from "lucide-react";

// --- Mock Data ---

const members = [
  {
    name: "Natalie Bennett",
    email: "natalie.bennett@fitzone.com",
    joinDate: "2024-02-17",
    status: "Active",
    avatar: "https://randomuser.me/api/portraits/women/85.jpg",
  },
  {
    name: "Sanjay Rao",
    email: "sanjay.rao@totalgym.io",
    joinDate: "2023-11-29",
    status: "Active",
    avatar: "https://randomuser.me/api/portraits/men/42.jpg",
  },
  {
    name: "Luis Alvarez",
    email: "luis.alvarez@musclemax.com",
    joinDate: "2024-03-04",
    status: "Inactive",
    avatar: "https://randomuser.me/api/portraits/men/75.jpg",
  },
  {
    name: "Maya Suzuki",
    email: "maya.suzuki@urbanflex.co",
    joinDate: "2023-12-14",
    status: "Active",
    avatar: "https://randomuser.me/api/portraits/women/43.jpg",
  },
];

const trainersClients = [
  {
    name: "Jordan Smith",
    progress: 88,
    avatar: "https://randomuser.me/api/portraits/men/14.jpg",
  },
  {
    name: "Priya Patel",
    progress: 64,
    avatar: "https://randomuser.me/api/portraits/women/48.jpg",
  },
  {
    name: "Andrei Petrov",
    progress: 92,
    avatar: "https://randomuser.me/api/portraits/men/36.jpg",
  },
];

const workoutPlan = [
  { exercise: "Barbell Squats", details: "4 sets x 8-10 reps", done: true },
  { exercise: "Walking Lunges", details: "3 sets x 20 steps", done: true },
  {
    exercise: "Hamstring Curl Machine",
    details: "3 sets x 12 reps",
    done: false,
  },
  {
    exercise: "Seated Leg Extension",
    details: "4 sets x 10-12 reps",
    done: false,
  },
  { exercise: "Standing Calf Raise", details: "4 sets x 18 reps", done: false },
];

const memberProgress = [
  { month: "Jan", weightLifted: 1850 },
  { month: "Feb", weightLifted: 2350 },
  { month: "Mar", weightLifted: 2975 },
  { month: "Apr", weightLifted: 3460 },
  { month: "May", weightLifted: 4280 },
  { month: "Jun", weightLifted: 5095 },
];

const classes = [
  { name: "Total Body Circuit", time: "5:15 PM", instructor: "Samir" },
  { name: "Yoga Flow", time: "6:10 PM", instructor: "Marta" },
  { name: "Spin HIIT", time: "7:05 PM", instructor: "Angela" },
];

// --- Sub-Components for UI Mockups ---

const AdminDashboardView: FC = () => (
  <motion.div
    key="admin"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.5, ease: "easeInOut" }}
    className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-1"
  >
    {/* Main Panel */}
    <div className="lg:col-span-2 space-y-6">
      <Card className="bg-secondary border-border shadow-lg shadow-primary/10">
        <CardHeader className="bg-gray-800 text-white flex items-center justify-between p-4">
          <CardTitle className="text-lg">Revenue Analytics</CardTitle>
          <CardDescription className="text-muted-foreground">
            Last 6 Months
          </CardDescription>
          <LineChart className="h-6 w-6 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="h-60 w-full flex items-end gap-[2%] px-4">
            {[25, 40, 60, 50, 75, 90].map((h, i) => (
              <div
                key={i}
                className="flex-1 bg-primary/20 rounded-t-md hover:bg-primary/40 transition-colors duration-300"
                style={{ height: `${h}%` }}
              >
                <div className="bg-primary h-1 rounded-t-md" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-secondary border-border">
        <CardHeader>
          <CardTitle className="font-subheading text-foreground">
            Member Management
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Recently active members
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead className="hidden sm:table-cell">
                  Join Date
                </TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={member.avatar} alt={member.name} />
                        <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-foreground">
                          {member.name}
                        </p>
                        <p className="text-sm text-muted-foreground hidden md:block">
                          {member.email}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {member.joinDate}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        member.status === "Active" ? "default" : "secondary"
                      }
                      className={
                        member.status === "Active"
                          ? "bg-success/20 text-success border-success/30"
                          : "bg-muted text-muted-foreground"
                      }
                    >
                      {member.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>

    {/* Side Panel */}
    <div className="space-y-6">
      <Card className="bg-secondary border-border shadow-lg shadow-primary/10">
        <CardHeader>
          <CardTitle className="font-subheading text-foreground">
            Gym Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-card rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-md">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <span className="text-foreground">Total Members</span>
            </div>
            <span className="font-bold font-subheading text-xl text-foreground">
              1,284
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-card rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-md">
                <DollarSign className="h-5 w-5 text-primary" />
              </div>
              <span className="text-foreground">Monthly Revenue</span>
            </div>
            <span className="font-bold font-subheading text-xl text-foreground">
              $48,320
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-card rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-success/10 rounded-md">
                <BarChart3 className="h-5 w-5 text-success" />
              </div>
              <span className="text-foreground">Member Growth</span>
            </div>
            <div className="flex items-center gap-1 text-success font-bold">
              <ArrowUp className="h-4 w-4" />
              <span>5.2%</span>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="bg-gradient-to-br from-primary/80 to-primary text-primary-foreground border-primary/50 relative overflow-hidden">
        <CardHeader>
          <CardTitle className="font-subheading">Need Assistance?</CardTitle>
          <CardDescription className="text-primary-foreground/80">
            Access support through your dashboard after signing in
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="secondary"
            className="bg-foreground/20 hover:bg-foreground/30 text-primary-foreground w-full"
            onClick={() => window.location.href = '/sign-in'}
          >
            Sign In for Support
          </Button>
        </CardContent>
      </Card>
    </div>
  </motion.div>
);

const TrainerHubView: FC = () => (
  <motion.div
    key="trainer"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.5, ease: "easeInOut" }}
    className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-1"
  >
    <Card className="bg-secondary border-border">
      <CardHeader>
        <CardTitle className="font-subheading text-foreground">
          Client Progress
        </CardTitle>
        <CardDescription className="text-muted-foreground">
          Monitor your clients&apos; consistency.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {trainersClients.map((client, i) => (
          <div key={i}>
            <div className="flex justify-between items-center mb-1">
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={client.avatar} alt={client.name} />
                  <AvatarFallback>{client.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <p className="text-sm font-medium text-foreground">
                  {client.name}
                </p>
              </div>
              <span className="text-sm font-bold text-primary">
                {client.progress}%
              </span>
            </div>
            <Progress value={client.progress} className="h-2" />
          </div>
        ))}
      </CardContent>
    </Card>

    <Card className="bg-secondary border-border shadow-lg shadow-primary/10">
      <CardHeader>
        <CardTitle className="font-subheading text-foreground">
          Workout Planner
        </CardTitle>
        <CardDescription className="text-muted-foreground">
          Drag & drop to build routines.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="p-3 bg-card rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Dumbbell className="text-primary h-5 w-5" />{" "}
            <span className="text-foreground">Bench Press</span>
          </div>
          <span className="text-muted-foreground text-sm">3 sets</span>
        </div>
        <div className="p-3 bg-card rounded-lg flex items-center justify-between border-2 border-dashed border-primary/50 opacity-70">
          <div className="flex items-center gap-3">
            <HeartPulse className="text-primary h-5 w-5" />{" "}
            <span className="text-foreground">Cardio: Running</span>
          </div>
          <span className="text-muted-foreground text-sm">20 mins</span>
        </div>
        <div className="p-3 bg-card rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bike className="text-primary h-5 w-5" />{" "}
            <span className="text-foreground">HIIT Cycle</span>
          </div>
          <span className="text-muted-foreground text-sm">15 mins</span>
        </div>
        <Button
          variant="outline"
          className="w-full border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
        >
          Add Exercise
        </Button>
      </CardContent>
    </Card>

    <Card className="bg-secondary border-border">
      <CardHeader>
        <CardTitle className="font-subheading text-foreground">
          Schedule Management
        </CardTitle>
        <CardDescription className="text-muted-foreground">
          Your appointments for today.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-4 p-3 bg-card rounded-lg items-center">
          <div className="flex flex-col items-center">
            <span className="font-bold text-lg text-primary">10</span>
            <span className="text-xs text-muted-foreground">AM</span>
          </div>
          <div className="w-px bg-border" />
          <div>
            <p className="font-medium text-foreground">Personal Training</p>
            <p className="text-sm text-muted-foreground">with Olivia M.</p>
          </div>
        </div>
        <div className="flex gap-4 p-3 bg-card rounded-lg items-center">
          <div className="flex flex-col items-center">
            <span className="font-bold text-lg text-primary">11</span>
            <span className="text-xs text-muted-foreground">AM</span>
          </div>
          <div className="w-px bg-border" />
          <div>
            <p className="font-medium text-foreground">Consultation</p>
            <p className="text-sm text-muted-foreground">with New Client</p>
          </div>
        </div>
        <div className="flex gap-4 p-3 bg-card/50 rounded-lg items-center opacity-60">
          <div className="flex flex-col items-center">
            <span className="font-bold text-lg text-muted-foreground">01</span>
            <span className="text-xs text-muted-foreground">PM</span>
          </div>
          <div className="w-px bg-border" />
          <div>
            <p className="font-medium text-foreground">Group HIIT Class</p>
            <p className="text-sm text-muted-foreground">Gym Floor</p>
          </div>
        </div>
      </CardContent>
    </Card>
  </motion.div>
);

const MemberPortalView: FC = () => (
  <motion.div
    key="member"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.5, ease: "easeInOut" }}
    className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-1"
  >
    {/* Main panel */}
    <div className="lg:col-span-2 space-y-6">
      <Card className="bg-secondary border-border shadow-lg shadow-primary/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-subheading text-foreground">
                Today&apos;s Workout: Leg Day
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Stay consistent, stay strong.
              </CardDescription>
            </div>
            <ClipboardList className="h-6 w-6 text-primary" />
          </div>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {workoutPlan.map((item, i) => (
              <li
                key={i}
                className={`flex items-center justify-between p-3 rounded-md transition-all ${
                  item.done ? "bg-card/50 text-muted-foreground" : "bg-card"
                }`}
              >
                <div>
                  <p
                    className={`font-medium ${!item.done && "text-foreground"}`}
                  >
                    {item.exercise}
                  </p>
                  <p className="text-sm">{item.details}</p>
                </div>
                <div
                  className={`h-6 w-6 rounded-full flex items-center justify-center border-2 ${
                    item.done ? "bg-primary border-primary" : "border-border"
                  }`}
                >
                  {item.done && (
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                      <Target className="h-4 w-4 text-primary-foreground" />
                    </motion.div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Card className="bg-secondary border-border">
        <CardHeader>
          <CardTitle className="font-subheading text-foreground">
            Progress Tracking
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Total volume lifted (kg) per month
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-48 w-full flex items-end justify-between px-2">
            {memberProgress.map((data, i) => (
              <div key={i} className="flex flex-col items-center gap-2 w-1/6">
                <div
                  className="w-[70%] bg-primary/20 rounded-t-sm group relative"
                  style={{ height: `${(data.weightLifted / 6000) * 100}%` }}
                >
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-card text-foreground text-xs px-2 py-1 rounded-md shadow-lg ">
                    {data.weightLifted} kg
                  </div>
                  <div className="bg-primary rounded-t-sm h-full" />
                </div>
                <span className="text-xs text-muted-foreground">
                  {data.month}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>

    {/* Side Panel */}
    <div className="space-y-6">
      <Card className="bg-secondary border-border shadow-lg shadow-primary/10">
        <CardHeader>
          <CardTitle className="font-subheading text-foreground">
            Book a Class
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Join a group session today!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {classes.map((c, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-3 bg-card rounded-lg"
            >
              <div>
                <p className="font-medium text-foreground">{c.name}</p>
                <p className="text-sm text-muted-foreground">
                  {c.time} with {c.instructor}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-primary hover:bg-primary/10 hover:text-primary"
              >
                <CalendarPlus className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card className="bg-secondary/50 border-border">
        <CardHeader className="flex flex-row items-center gap-4">
          <div className="p-3 bg-primary/20 rounded-lg">
            <Clock className="h-6 w-6 text-primary" />
          </div>
          <div>
            <CardTitle className="font-subheading text-base text-foreground">
              Next Session
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Upper Body with Alex
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-lg font-bold text-foreground">
            Tomorrow, 11:00 AM
          </p>
        </CardContent>
      </Card>
    </div>
  </motion.div>
);

// --- Main App UI Showcase Component ---

const Showcase: FC = () => {
  return (
    <section className="w-full bg-background py-20 sm:py-24 lg:py-32">
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="container mx-auto px-4"
      >
        <div className="text-center mb-12">
          <h2 className="font-heading text-4xl md:text-5xl lg:text-6xl font-bold text-foreground tracking-wide">
            See It In <span className="text-primary">Action</span>
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
            Explore our unified platform from every perspective. Powerful tools
            for everyone in your fitness community.
          </p>
        </div>

        <Tabs defaultValue="admin" className="w-full">
          <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-3 bg-card p-1.5 rounded-lg border border-border">
            <TabsTrigger
              value="admin"
              className="font-subheading data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              Admin Dashboard
            </TabsTrigger>
            <TabsTrigger
              value="trainer"
              className="font-subheading data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              Trainer Hub
            </TabsTrigger>
            <TabsTrigger
              value="member"
              className="font-subheading data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              Member Portal
            </TabsTrigger>
          </TabsList>

          <div className="relative mt-8">
            <div className="absolute -inset-x-10 top-0 h-[300px] bg-primary/5 blur-[100px] -z-10" />

            <TabsContent value="admin">
              <AdminDashboardView />
            </TabsContent>
            <TabsContent value="trainer">
              <TrainerHubView />
            </TabsContent>
            <TabsContent value="member">
              <MemberPortalView />
            </TabsContent>
          </div>
        </Tabs>
      </motion.div>
    </section>
  );
};

export default Showcase;
