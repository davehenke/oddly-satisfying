#include "optics.h"

Vec gold, violet, cyan;
float timeSec, roll, energy;
int order, layers;

float glow(float x) { return 1/(1+x*x); }
float length(float x,float y) { return std::sqrt(x*x+y*y); }
Vec mix(Vec a, Vec b, float t) { return a*(1-t)+b*t; }

struct Hit {
    float distance = 100;
    Vec pos{}, normal{};
    int layer = -1;
    bool eye = false;
};

// Rays are transformed into the local coordinate frame of each radial vault.
void ellipsoid(Hit& best, Vec o, Vec d, Vec center, Vec radius, int layer, bool eye) {
    const Vec inv{1/radius.x,1/radius.y,1/radius.z};
    const Vec p=(o-center)*inv, v=d*inv;
    const float a=v.dot(v), b=p.dot(v);
    const float delta=b*b-a*(p.dot(p)-1);
    if (delta<=0) return;
    float near=(-b-std::sqrt(delta))/a;
    if (near<=0 || near>=best.distance) return;
    Vec point=p+v*near;
    if (eye && layer==0 && length(point.x,point.y)<0.23f+0.062f*std::sin(timeSec*3)) return;
    best={near,point,(point*inv).unit(),layer,eye};
}

Vec iris(Vec p, Vec n, int layer) {
    const float a=std::atan2(p.y,p.x), r=length(p.x,p.y);
    const float pupil=0.23f+0.062f*std::sin(timeSec*3);
    float vein=a*71+2.6f*std::sin(13*r+6*a+timeSec)+0.91f*std::sin(31*a-26*r);
    const float fibers=0.5f+0.5f*std::cos(vein+0.8f*std::sin(39*r+11*a));
    const float thread=square(0.5f+0.5f*std::cos(131*a+4*std::sin(4*a+8*r)));
    float corona=glow(14*(r-pupil-0.066f-0.06f*fibers));
    const float rim=glow(76*(r-0.685f));
    Vec pigment=mix(cyan,violet,smooth((r-0.23f)*2.6f));
    if (layer>0) pigment=mix(gold,cyan,0.3f);
    Vec color=pigment*((0.015f+0.51f*fibers+thread*0.33f)*smooth((0.68f-r)*10));
    color=color + gold*(corona*0.62f+2.3f*glow(172*(r-pupil))) + cyan*(0.75f*rim);
    if (r<pupil) color=violet*0.014f;
    if (r>0.72f) {
        const float nerve=glow(10*std::sin(vein*0.22f+4*r));
        color=violet*(0.089f+0.08f*std::cos(a*8+15*r))+gold*(nerve*0.83f+1.3f*glow(69*(r-0.94f)));
    }
    float light=glow(19*(n.x+0.33f))*glow(43*(n.y-0.44f));
    float rimLight=glow(48*(r-0.87f))*sat(0.7f*p.y-0.63f*p.x);
    return color+white*(3.4f*light+1.2f*rimLight);
}

Vec rib(Vec p, Vec n, int layer) {
    float a=std::atan2(p.y,p.z);
    float ribbing=34*p.x+1.6f*std::cos(5*a+4*p.x);
    float ring=glow(7*std::cos(ribbing));
    float nerve=glow(9*std::sin(8*a+1.6f*std::sin(9*p.x+timeSec)));
    float line=glow(26*std::sin(a*3-0.3f*std::sin(5*p.x)));
    float light=sat(n.dot(Vec{-0.67f,0.62f,0.4f}));
    float edge=std::pow(1-sat(n.z),2.4f);
    float fire=glow(12*(p.x-0.78f*std::sin(timeSec*1.8f-layer*0.78f)));
    float hot=0.5f+0.5f*std::sin(roll+layer*1.6f);
    Vec metal=mix(violet,gold,hot);
    float wire=glow(23*std::sin(a*9+0.45f*std::cos(ribbing*0.5f)));
    return metal*((light*light+edge)*(0.17f+0.42f*ring)+0.004f)
        + gold*(0.82f*edge+line*(0.53f+1.2f*fire)+0.42f*nerve*ring)
        + cyan*(0.065f*nerve+0.45f*fire*ring+wire*(0.05f+fire*0.6f))
        + white*(std::pow(light,36.f)*0.65f);
}

Vec cathedral(Vec o,Vec d) {
    Hit hit;
    float light=0, transmission=1;
    for (int level=0;level<3;level++) {
        const float z=-5.6f*level;
        const float axis=(z-o.z)/d.z;
        if (axis < -0.5f) continue;
        if (axis-3>hit.distance) break;
        ellipsoid(hit,o,d,{0,0,z},{0.82f,0.82f,0.62f},0,true);
        for (int i=0;i<layers;i++) {
            float size=std::pow(1.265f,float(i));
            float centerZ=z-0.49f+0.43f*i;
            float t=(centerZ-o.z)/d.z;
            if (t<0 || t>hit.distance+size*0.5f) continue;
            Vec q=o+d*t;
            float r=length(q.x,q.y);
            float breath=1+energy*0.135f*std::sin(timeSec*2.4f-i*0.96f);
            float reach=size*breath;
            light+=glow(19*(r/reach-0.69f));
            if (r<reach*0.38f || r>reach*2.1f) continue;
            const float period=tau/(order+(i%3)*2);
            float spin=roll*(i%2 ? 1.f : -0.61f)+i*1.17f;
            float theta=std::atan2(q.y,q.x);
            float branch=spin+period*std::round((theta-spin)/period);
            for (int side=0;side<=1;side++) {
                const float a=branch+(side ? std::copysign(period,theta-branch) : 0);
                const float c=std::cos(a),s=std::sin(a);
                Vec origin{c*o.x+s*o.y,c*o.y-s*o.x,o.z-centerZ};
                Vec direction{c*d.x+s*d.y,c*d.y-s*d.x,d.z};
                float width=period*0.45f*reach;
                ellipsoid(hit,origin,direction,{1.11f*reach,0,0},
                    {reach*0.52f,width,size*0.19f},i+1,false);
                if (i%2==0) {
                    float jewel=width*0.59f;
                    ellipsoid(hit,origin,direction,{reach*0.89f,0,size*0.132f},
                        {jewel,jewel,jewel*0.72f},i+1,true);
                }
            }
        }
        if (hit.layer>=0) break;
        transmission*=0.018f+0.982f*smooth((1.76f-axis)*0.84f);
    }
    float a=std::atan2(d.y,d.x);
    float shade=0.6f+0.4f*std::cos(6*a+roll);
    Vec haze=mix(gold,violet,0.24f+0.22f*std::sin(timeSec*0.64f));
    Vec color=haze*(0.65f+shade*0.34f);
    if (hit.layer>=0) {
        color=hit.eye ? iris(hit.pos,hit.normal,hit.layer) : rib(hit.pos,hit.normal,hit.layer);
        color=mix(color,haze,smooth((hit.distance-1.2f)/8.8f)*0.047f);
    }
    return (color + haze*(light*0.033f*shade))*transmission;
}

int main() {
    int width,height;
    Vec origin,forward,right,up;
    if (!(std::cin >> width >> height >> origin >> forward >> right >> up
        >> gold >> violet >> cyan >> timeSec >> roll >> energy >> order >> layers)) return 1;
    return renderFrame(width,height,origin,forward,right,up,cathedral);
}
