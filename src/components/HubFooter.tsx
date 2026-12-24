import type { LucideIcon } from 'lucide-react';

import { siDiscord, siGithub } from 'simple-icons';

type HubFooterProps = {
  disclaimer: string;
  discordUrl: string;
  githubUrl: string;
  homeLabel: string;
  homeUrl: string;
  note?: string;
  platforms?: {
    label: string;
    links: ReadonlyArray<{ href: string; icon?: LucideIcon; label: string }>;
  };
};

export const HubFooter = ({
  disclaimer,
  discordUrl,
  githubUrl,
  homeLabel,
  homeUrl,
  note,
  platforms,
}: HubFooterProps) => (
  <footer className="mt-8 border-t bg-card print:hidden">
    <div className="container mx-auto grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-3 py-5 text-sm text-muted-foreground lg:grid-cols-[auto_1fr_auto]">
      <a
        className="-ms-1 inline-flex w-fit items-center gap-1.5 rounded-sm py-1 text-base font-bold tracking-tight text-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        href={homeUrl}
      >
        <img
          alt=""
          className="size-8 object-contain"
          height={32}
          src="/logo.png"
          width={32}
        />
        {homeLabel}
      </a>
      <div className="col-span-full row-start-2 grid gap-1 text-pretty lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:border-s lg:ps-5">
        <p>{disclaimer}</p>
        {note ? <p>{note}</p> : null}
      </div>
      <div className="col-start-2 row-start-1 flex items-center gap-2 lg:col-start-3">
        {[
          { href: githubUrl, icon: siGithub },
          { href: discordUrl, icon: siDiscord },
        ].map(({ href, icon }) => (
          <a
            aria-label={icon.title}
            className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            href={href}
            key={href}
            rel="noopener noreferrer"
            target="_blank"
          >
            <svg
              aria-hidden="true"
              className="size-5"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d={icon.path} />
            </svg>
          </a>
        ))}
      </div>
      {platforms && platforms.links.length > 0 ? (
        <nav
          aria-label={platforms.label}
          className="col-span-full grid gap-y-1 lg:grid-cols-subgrid lg:items-center"
        >
          <span className="font-medium">{platforms.label}</span>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-foreground min-[23rem]:grid-cols-3 md:flex md:flex-wrap md:gap-x-6 lg:col-span-2 lg:ps-5">
            {platforms.links.map(({ href, icon: Icon, label }) => (
              <a
                className="inline-flex min-h-9 items-center gap-1.5 rounded-sm py-1.5 font-medium underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                href={href}
                key={href}
                rel="noopener noreferrer"
                target="_blank"
              >
                {Icon ? (
                  <Icon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                ) : null}
                {label}
              </a>
            ))}
          </div>
        </nav>
      ) : null}
    </div>
  </footer>
);
