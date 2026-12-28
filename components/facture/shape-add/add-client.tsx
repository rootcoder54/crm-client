import { Button, buttonVariants } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Ban, Plus } from "lucide-react";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useTransition } from "react";
import { createClient } from "@/services/client.service";
import { toast } from "sonner";
import { LoaderOne } from "@/components/ui/loader";
import { InvoiceDraft } from "@/lib/invoice-draft";

interface Props {
    update: <K extends keyof InvoiceDraft>(
        key: K,
        value: InvoiceDraft[K],
    ) => void;
    reload: () => void;
}

export function AddClientFacture({ update,reload }: Props) {
    const [isPending, transition] = useTransition();

    const schema = z.object({
        nomClient: z.string(),
        sigle: z.string(),
        adresse: z.string(),
        telephone: z.string(),
        activite: z.string(),
        numero: z.string(),
        dateInscription: z.string().refine((val) => !isNaN(Date.parse(val)), {
            message: "La date doit être au format valide (YYYY-MM-DD)",
        }),
    });

    const form = useForm<z.infer<typeof schema>>({
        resolver: zodResolver(schema),
        defaultValues: {
            nomClient: "",
            sigle: "",
            adresse: "",
            telephone: "",
            activite: "",
            numero: "",
            dateInscription: "",
        },
    });

    function onSubmit(values: z.infer<typeof schema>) {
        transition(() => {
            createClient(values)
                .then((data) => {
                    console.log(data);
                    reload();
                    update("clientId", data.id);
                    form.reset();
                    toast.success("Client ajouté avec succès")
                })
                .catch(() => {
                    toast.error("Une erreur est survenue");
                });
        });
    }
    if (isPending) {
        return (
            <div className="h-24 flex items-center w-full justify-center text-center">
                <LoaderOne />
            </div>
        );
    }
    return (
        <Dialog>
            <DialogTrigger className={cn(buttonVariants({ variant: "blue" }))}>
                Nouveau client
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Nouveau client</DialogTitle>
                    <DialogDescription>
                        Centralisez les coordonnées et les informations de votre client Malisystem.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)}>
                        <div className="-mx-4 no-scrollbar max-h-[70vh] overflow-y-auto px-4 crm-workspace crm-form-page w-full">
                            <div className="crm-form-body">
                                <FormField
                                    control={form.control}
                                    name="nomClient"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nom</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="sigle"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Sigle</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="adresse"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Adresse</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="telephone"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Telephone</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="activite"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Activité</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="numero"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Numero</FormLabel>
                                            <FormControl>
                                                <Input {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="dateInscription"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Date d&apos;achat</FormLabel>
                                            <FormControl>
                                                <Input placeholder="YYYY-MM-DD" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="submit"><Plus /> Enregistrer</Button>
                            <DialogClose className={cn(buttonVariants({ variant: "danger" }))}> <Ban />Annuler</DialogClose>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
